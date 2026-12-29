import { all, get, setting } from './db.ts';
import { calendar } from './providers/index.ts';
import { saveEvent } from './providers/calendar.ts';
import type { Busy } from './providers/types.ts';
import { addDays, zonedToUtc, zurichDate } from './time.ts';

/** Weekday (0 = Sunday) to opening time, or null when closed. */
export type Hours = Record<string, { from: string; to: string } | null>;
export const DEFAULT_HOURS: Hours = {
	0: null, 1: null, 2: { from: '18:00', to: '21:00' }, 3: null, 4: { from: '18:00', to: '21:00' }, 5: null, 6: { from: '09:00', to: '13:00' }
};
export const hours = () => setting<Hours>('workbench_hours', DEFAULT_HOURS);

/** First gap of `minutes` inside the opening hours that touches no busy time. */
export function findSlot(open: Hours, busy: Busy[], earliest: Date, minutes: number, horizonDays = 60): Busy | null {
	const need = minutes * 60000;
	for (let i = 0; i <= horizonDays; i++) {
		const day = zurichDate(new Date(earliest.getTime() + i * 864e5));
		const h = open[new Date(`${day}T12:00:00Z`).getUTCDay()];
		if (!h) continue;
		const close = zonedToUtc(day, h.to).getTime();
		let start = Math.max(zonedToUtc(day, h.from).getTime(), earliest.getTime());
		start = Math.ceil(start / 9e5) * 9e5; // Quarter hours.
		for (;;) {
			if (start + need > close) break;
			const clash = busy.find((b) => b.start.getTime() < start + need && b.end.getTime() > start);
			if (!clash) return { start: new Date(start), end: new Date(start + need) };
			start = Math.ceil(Math.max(clash.end.getTime(), start + 1) / 9e5) * 9e5;
		}
	}
	return null;
}

interface Step { key: string; title: string; minutes: number; afterDays: number }
const KIT: Step[] = [
	{ key: 'order', title: 'Order parts', minutes: 30, afterDays: 0 },
	{ key: 'build', title: 'Assemble / Flash / QA', minutes: 120, afterDays: 4 },
	{ key: 'post', title: 'Pack & Post', minutes: 30, afterDays: 0 }
];
const MAIL_IN: Step[] = [
	{ key: 'flash', title: 'Flash & QA Mail-In', minutes: 90, afterDays: 0 },
	{ key: 'post', title: 'Pack & Post', minutes: 30, afterDays: 0 }
];

export async function bookOrder(orderId: string, from = new Date()) {
	const order = get<{ id: string; kind: string; cart: string }>('SELECT id, kind, cart FROM orders WHERE id = ?', orderId);
	if (!order || order.kind === 'digital') return [];
	let restore = false;
	try {
		const parsed = JSON.parse(order.cart || '{}');
		restore = Boolean(parsed?.hardware?.restore || parsed?.flash?.restore);
	} catch {}
	const cal = calendar();
	const horizon = new Date(Date.parse(addDays(from.toISOString(), 75)));
	const mine = all<{ starts_at: string; ends_at: string }>('SELECT starts_at, ends_at FROM calendar_events WHERE ends_at > ? AND (order_id IS NULL OR order_id <> ?)', from.toISOString(), orderId)
		.map((e) => ({ start: new Date(e.starts_at), end: new Date(e.ends_at) }));
	const busy = [...mine, ...(await cal.busy(from, horizon))];
	let earliest = from;
	const booked = [];
	for (const s of order.kind === 'kit' ? KIT : MAIL_IN) {
		const addRestore = restore && (s.key === 'build' || s.key === 'flash');
		const title = addRestore ? `${s.title} + Backup Restore` : s.title;
		const minutes = addRestore ? s.minutes + 30 : s.minutes;
		// The UID stays the same, so a repeated run moves the event and adds none.
		const uid = `${order.id}-${s.key}@heimcloud`.toLowerCase();
		const slot = findSlot(hours(), busy, new Date(earliest.getTime() + s.afterDays * 864e5), minutes);
		if (!slot) throw new Error('No free workbench time in the next 60 days. Check the workbench hours.');
		const event = { uid, title: `${title} · ${order.id}`, description: `Heimcloud order ${order.id}`, ...slot };
		await cal.put(event);
		saveEvent(event, order.id, cal.mode === 'live' ? 'rustical' : 'local');
		busy.push(slot);
		earliest = slot.end;
		booked.push(event);
	}
	return booked;
}
