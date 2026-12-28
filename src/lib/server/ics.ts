import { zonedToUtc } from './time.ts';
import type { Busy } from './providers/types.ts';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 lines are at most 75 octets; a UTF-8 character is never cut in two. */
export function fold(line: string): string {
	const out: string[] = [];
	let cur = '';
	let len = 0;
	for (const ch of line) {
		const n = Buffer.byteLength(ch);
		if (len + n > (out.length ? 74 : 75)) {
			out.push(cur);
			cur = '';
			len = 0;
		}
		cur += ch;
		len += n;
	}
	out.push(cur);
	return out.join('\r\n ');
}

export function buildIcs(e: { uid: string; title: string; description: string; start: Date; end: Date }, at = new Date()): string {
	return [
		'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Heimcloud Verein//Platform//DE', 'BEGIN:VEVENT',
		`UID:${e.uid}`, `DTSTAMP:${stamp(at)}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.end)}`,
		`SUMMARY:${text(e.title)}`, `DESCRIPTION:${text(e.description)}`, 'TRANSP:OPAQUE', 'END:VEVENT', 'END:VCALENDAR'
	].map(fold).join('\r\n') + '\r\n';
}

interface Prop { params: Record<string, string>; value: string }
function when(p: Prop | undefined): { at: Date; allDay: boolean } | null {
	const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/.exec(p?.value ?? '');
	if (!m) return null;
	const date = `${m[1]}-${m[2]}-${m[3]}`;
	if (!m[4]) return { at: zonedToUtc(date, '00:00'), allDay: true };
	const time = `${m[4]}:${m[5]}:${m[6]}`;
	if (m[7]) return { at: new Date(`${date}T${time}Z`), allDay: false };
	try {
		return { at: zonedToUtc(date, time, p!.params.TZID ?? 'Europe/Zurich'), allDay: false };
	} catch {
		return { at: zonedToUtc(date, time), allDay: false }; // Custom zone names, e.g. from Outlook.
	}
}
function duration(v: string): number {
	const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v);
	return m ? ((+(m[1] ?? 0) * 7 + +(m[2] ?? 0)) * 86400 + +(m[3] ?? 0) * 3600 + +(m[4] ?? 0) * 60 + +(m[5] ?? 0)) * 1000 : 0;
}

/** Busy times in [from, to), including simple daily, weekly, monthly and yearly repeats. */
export function parseBusy(ics: string, from: Date, to: Date): Busy[] {
	const out: Busy[] = [];
	const lines = ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
	const moved = new Set<string>(); // Single instances of a series that were changed.
	const events: Map<string, Prop[]>[] = [];
	let cur: Map<string, Prop[]> | null = null;
	let nested = 0;
	for (const line of lines) {
		if (line === 'BEGIN:VEVENT') { cur = new Map(); nested = 0; continue; }
		if (!cur) continue;
		if (line === 'END:VEVENT') { events.push(cur); cur = null; continue; }
		if (line.startsWith('BEGIN:')) nested++;
		else if (line.startsWith('END:')) nested--;
		else if (nested === 0) {
			const m = /^([A-Z0-9-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/i.exec(line);
			if (!m) continue;
			const params = Object.fromEntries(m[2].split(';').filter(Boolean).map((p) => { const [k, v = ''] = p.split('='); return [k.toUpperCase(), v.replace(/"/g, '')]; }));
			const key = m[1].toUpperCase();
			cur.set(key, [...(cur.get(key) ?? []), { params, value: m[3] }]);
		}
	}
	const one = (e: Map<string, Prop[]>, k: string) => e.get(k)?.[0];
	for (const e of events) {
		const rid = when(one(e, 'RECURRENCE-ID'));
		if (rid) moved.add(`${one(e, 'UID')?.value}|${rid.at.getTime()}`);
	}
	for (const e of events) {
		if (one(e, 'STATUS')?.value === 'CANCELLED' || one(e, 'TRANSP')?.value === 'TRANSPARENT') continue;
		const start = when(one(e, 'DTSTART'));
		if (!start) continue;
		const end = when(one(e, 'DTEND'));
		const dur = one(e, 'DURATION');
		const length = end ? end.at.getTime() - start.at.getTime() : dur ? duration(dur.value) : start.allDay ? 864e5 : 0;
		const skip = new Set((e.get('EXDATE') ?? []).flatMap((p) => p.value.split(',').map((value) => when({ params: p.params, value })?.at.getTime())));
		const uid = one(e, 'UID')?.value;
		const isInstance = e.has('RECURRENCE-ID');
		const add = (at: Date) => {
			if (at < to && at.getTime() + length > from.getTime() && !skip.has(at.getTime()) && (isInstance || !moved.has(`${uid}|${at.getTime()}`)))
				out.push({ start: at, end: new Date(at.getTime() + length) });
		};
		const rule = isInstance ? undefined : one(e, 'RRULE')?.value;
		if (!rule) { add(start.at); continue; }
		const r = Object.fromEntries(rule.split(';').map((p) => p.split('='))) as Record<string, string>;
		const every = Math.max(1, Number(r.INTERVAL ?? 1));
		const until = r.UNTIL ? when({ params: {}, value: r.UNTIL })?.at : null;
		const stop = until && until < to ? until.getTime() : to.getTime();
		let left = r.COUNT ? Number(r.COUNT) : Infinity;
		const days = r.BYDAY?.split(',').map((d) => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].indexOf(d.slice(-2)));
		// Step in local wall-clock days, so a 09:00 meeting stays at 09:00 over DST.
		const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', hourCycle: 'h23', dateStyle: 'short', timeStyle: 'medium' }).format(start.at);
		const [d0, t0] = [local.slice(0, 10), local.slice(-8)];
		const first = new Date(`${d0}T00:00:00Z`);
		const week0 = first.getTime() - ((first.getUTCDay() + 6) % 7) * 864e5;
		for (let i = 0; i < 366 * 30 && left > 0; i++) {
			const day = new Date(first.getTime() + i * 864e5);
			const hit =
				r.FREQ === 'DAILY' ? i % every === 0 && (!days || days.includes(day.getUTCDay()))
				: r.FREQ === 'WEEKLY' ? Math.floor((day.getTime() - week0) / 6048e5) % every === 0 && (days ?? [first.getUTCDay()]).includes(day.getUTCDay())
				: r.FREQ === 'MONTHLY' ? day.getUTCDate() === first.getUTCDate() && ((day.getUTCFullYear() - first.getUTCFullYear()) * 12 + day.getUTCMonth() - first.getUTCMonth()) % every === 0
				: r.FREQ === 'YEARLY' ? day.getUTCDate() === first.getUTCDate() && day.getUTCMonth() === first.getUTCMonth() && (day.getUTCFullYear() - first.getUTCFullYear()) % every === 0
				: i === 0;
			if (!hit) continue;
			const at = zonedToUtc(day.toISOString().slice(0, 10), t0);
			if (at.getTime() > stop) break;
			left--;
			add(at);
		}
	}
	return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}
