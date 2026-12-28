export const now = () => new Date().toISOString();
export const today = () => zurichDate(new Date());
export const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * 864e5).toISOString();
export function addMonths(iso: string, months: number): string {
	const d = new Date(iso);
	const day = d.getUTCDate();
	d.setUTCDate(1);
	d.setUTCMonth(d.getUTCMonth() + months);
	const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
	d.setUTCDate(Math.min(day, last));
	return d.toISOString();
}
export const nextPeriod = (iso: string, interval: 'month' | 'year') => addMonths(iso, interval === 'month' ? 1 : 12);

const parts = new Intl.DateTimeFormat('en-CA', {
	timeZone: 'Europe/Zurich', hourCycle: 'h23',
	year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
});
function zurichParts(d: Date): Record<string, string> {
	return Object.fromEntries(parts.formatToParts(d).map((p) => [p.type, p.value]));
}
/** Calendar date in Zurich: the day a booking belongs to. */
export function zurichDate(d: Date): string {
	const p = zurichParts(d);
	return `${p.year}-${p.month}-${p.day}`;
}
export const currentMonth = () => today().slice(0, 7);

/** Wall-clock time in a zone to an instant. Handles the DST switch by a second pass. */
export function zonedToUtc(date: string, time: string, zone = 'Europe/Zurich'): Date {
	const want = Date.parse(`${date}T${time.length === 5 ? `${time}:00` : time}Z`);
	const fmt = zone === 'Europe/Zurich' ? parts : new Intl.DateTimeFormat('en-CA', {
		timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
	});
	const offset = (t: number) => {
		const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
		return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - t;
	};
	const first = want - offset(want);
	return new Date(want - offset(first));
}
