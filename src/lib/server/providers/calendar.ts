import { config } from '../config.ts';
import { all, run } from '../db.ts';
import { buildIcs, parseBusy } from '../ics.ts';
import { now } from '../time.ts';
import { record } from './log.ts';
import type { Busy, CalendarProvider } from './types.ts';

type Event = Parameters<CalendarProvider['put']>[0];

/** Keeps jobs in this app only. Used in the sandbox, and until RustiCal is set. */
export class MockCalendar implements CalendarProvider {
	mode = 'mock' as const;
	async busy(): Promise<Busy[]> {
		return [];
	}
	async put(e: Event) {
		record('rustical', 'mock', 'PUT event', buildIcs(e), 'Kept in this app only.');
	}
	async test() {
		return 'No RustiCal is connected. Jobs are kept in this app.';
	}
}

const xmlDecode = (s: string) =>
	s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
		.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
export const calendarData = (xml: string) => [...xml.matchAll(/<(?:[\w-]+:)?calendar-data\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?calendar-data>/g)].map((m) => xmlDecode(m[1]));

/** CalDAV over HTTP with a RustiCal app token as password. */
export class RustiCalProvider implements CalendarProvider {
	mode = 'live' as const;
	private url(calendar: string, file = '') {
		const { url, username } = config().rustical;
		const base = /\/caldav/.test(url) ? url : `${url}/caldav`;
		return `${base}/principal/${encodeURIComponent(username)}/${encodeURIComponent(calendar)}/${file}`;
	}
	private request(method: string, url: string, body?: string, headers: Record<string, string> = {}) {
		const { username, password } = config().rustical;
		return fetch(url, {
			method, body, signal: AbortSignal.timeout(15000),
			headers: { authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`, 'content-type': 'application/xml; charset=utf-8', ...headers }
		});
	}
	async busy(from: Date, to: Date): Promise<Busy[]> {
		const z = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
		const range = `start="${z(from)}" end="${z(to)}"`;
		const body = `<?xml version="1.0" encoding="utf-8"?><C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><D:prop><C:calendar-data/></D:prop><C:filter><C:comp-filter name="VCALENDAR"><C:comp-filter name="VEVENT"><C:time-range ${range}/></C:comp-filter></C:comp-filter></C:filter></C:calendar-query>`;
		const { personalCalendar, jobsCalendar } = config().rustical;
		const lists = await Promise.all([...new Set([personalCalendar, jobsCalendar])].map(async (c) => {
			const r = await this.request('REPORT', this.url(c), body, { depth: '1' });
			if (!r.ok) throw new Error(`RustiCal REPORT on "${c}" answered HTTP ${r.status}`);
			return calendarData(await r.text()).flatMap((ics) => parseBusy(ics, from, to));
		}));
		return lists.flat();
	}
	async put(e: Event) {
		const r = await this.request('PUT', this.url(config().rustical.jobsCalendar, `${encodeURIComponent(e.uid)}.ics`), buildIcs(e), { 'content-type': 'text/calendar; charset=utf-8' });
		record('rustical', 'live', 'PUT event', { uid: e.uid, title: e.title, start: e.start }, { status: r.status });
		if (!r.ok) throw new Error(`RustiCal PUT answered HTTP ${r.status}`);
	}
	async test() {
		const body = '<?xml version="1.0" encoding="utf-8"?><D:propfind xmlns:D="DAV:"><D:prop><D:displayname/></D:prop></D:propfind>';
		const { personalCalendar, jobsCalendar } = config().rustical;
		for (const c of [personalCalendar, jobsCalendar]) {
			const r = await this.request('PROPFIND', this.url(c), body, { depth: '0' });
			if (!r.ok) throw new Error(r.status === 401 ? 'RustiCal refused the login. Use an app token as password.' : `Calendar "${c}" answered HTTP ${r.status}.`);
		}
		return `Connected. "${personalCalendar}" is read for busy times, jobs go to "${jobsCalendar}".`;
	}
}

export const events = () => all('SELECT * FROM calendar_events ORDER BY starts_at');
export const saveEvent = (e: Event, orderId: string | null, provider: string) =>
	run(`INSERT INTO calendar_events (uid, order_id, title, starts_at, ends_at, provider, created_at) VALUES (?,?,?,?,?,?,?)
	     ON CONFLICT (uid) DO UPDATE SET title = excluded.title, starts_at = excluded.starts_at, ends_at = excluded.ends_at, provider = excluded.provider`,
	e.uid, orderId, e.title, e.start.toISOString(), e.end.toISOString(), provider, now());
