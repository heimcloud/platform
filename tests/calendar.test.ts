import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { all } from '../src/lib/server/db.ts';
import { createOrder } from '../src/lib/server/checkout.ts';
import { simulatePayment } from '../src/lib/server/dev.ts';
import { buildIcs, fold, parseBusy } from '../src/lib/server/ics.ts';
import { calendarData, RustiCalProvider } from '../src/lib/server/providers/calendar.ts';
import { bookOrder, DEFAULT_HOURS, findSlot } from '../src/lib/server/workbench.ts';
import { parseWsdl, toHosttech } from '../src/lib/server/providers/domain.ts';
import { migaduRecords } from '../src/lib/server/providers/mailhost.ts';
import { fresh } from './setup.ts';

beforeEach(() => void fresh());
afterEach(() => vi.unstubAllGlobals());
const D = (s: string) => new Date(s);

test('finds the first gap in the workbench hours', () => {
	// 2027-01-05 is a Tuesday: open 18:00 to 21:00 in Zurich, 17:00Z to 20:00Z.
	expect(findSlot(DEFAULT_HOURS, [], D('2027-01-04T08:00:00Z'), 120)!.start).toEqual(D('2027-01-05T17:00:00Z'));
	const busy = [{ start: D('2027-01-05T17:00:00Z'), end: D('2027-01-05T18:10:00Z') }];
	expect(findSlot(DEFAULT_HOURS, busy, D('2027-01-04T08:00:00Z'), 60)!.start).toEqual(D('2027-01-05T18:15:00Z'));
	// Too long for the rest of the evening, so Thursday.
	expect(findSlot(DEFAULT_HOURS, busy, D('2027-01-04T08:00:00Z'), 120)!.start).toEqual(D('2027-01-07T17:00:00Z'));
	// Summer time: 18:00 in Zurich is 16:00Z.
	expect(findSlot(DEFAULT_HOURS, [], D('2027-07-05T08:00:00Z'), 60)!.start).toEqual(D('2027-07-06T16:00:00Z'));
	expect(findSlot(DEFAULT_HOURS, [], D('2027-01-04T08:00:00Z'), 600)).toBeNull();
});
test('writes valid iCalendar and reads it back', () => {
	const ics = buildIcs({ uid: 'a@heimcloud', title: 'Assemble, Flash; QA', description: 'ä'.repeat(80) + '\nZeile 2', start: D('2027-01-05T17:00:00Z'), end: D('2027-01-05T19:00:00Z') });
	expect(ics).toContain('DTSTART:20270105T170000Z\r\n');
	expect(ics).toContain('SUMMARY:Assemble\\, Flash\\; QA');
	for (const l of ics.split('\r\n')) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
	expect(fold('x'.repeat(200)).replace(/\r\n /g, '')).toBe('x'.repeat(200));
	expect(parseBusy(ics, D('2027-01-01T00:00:00Z'), D('2027-02-01T00:00:00Z'))).toEqual([{ start: D('2027-01-05T17:00:00Z'), end: D('2027-01-05T19:00:00Z') }]);
});
test('reads repeats, exceptions, all-day events and time zones', () => {
	const ics = ['BEGIN:VCALENDAR',
		'BEGIN:VEVENT', 'UID:w', 'DTSTART;TZID=Europe/Zurich:20270302T180000', 'DTEND;TZID=Europe/Zurich:20270302T190000', 'RRULE:FREQ=WEEKLY;BYDAY=TU;COUNT=6', 'EXDATE;TZID=Europe/Zurich:20270309T180000', 'BEGIN:VALARM', 'TRIGGER:-PT15M', 'DURATION:PT5M', 'END:VALARM', 'END:VEVENT',
		'BEGIN:VEVENT', 'UID:w', 'RECURRENCE-ID;TZID=Europe/Zurich:20270316T180000', 'DTSTART;TZID=Europe/Zurich:20270317T100000', 'DURATION:PT30M', 'END:VEVENT',
		'BEGIN:VEVENT', 'UID:d', 'DTSTART;VALUE=DATE:20270305', 'DTEND;VALUE=DATE:20270306', 'END:VEVENT',
		'BEGIN:VEVENT', 'UID:t', 'TRANSP:TRANSPARENT', 'DTSTART:20270304T100000Z', 'DTEND:20270304T110000Z', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
	expect(parseBusy(ics, D('2027-03-01T00:00:00Z'), D('2027-04-01T00:00:00Z')).map((b) => b.start.toISOString().slice(0, 16))).toEqual([
		'2027-03-02T17:00', '2027-03-04T23:00', '2027-03-17T09:00', '2027-03-23T17:00', '2027-03-30T16:00'
	]);
});
test('a kit gets three jobs in order; a mail-in parcel gets two once it arrives', async () => {
	const kit = await createOrder({ hardware: { base: 'minipc', storage: 'own', mount: 'desk' } }, { email: 'a@example.org', name: '', lang: 'de' });
	await simulatePayment(kit.order);
	const events = () => all<{ title: string; starts_at: string; ends_at: string; order_id: string }>('SELECT * FROM calendar_events ORDER BY starts_at');
	expect(events().map((e) => e.title.split(' · ')[0])).toEqual(['Order parts', 'Assemble / Flash / QA', 'Pack & Post']);
	expect(Date.parse(events()[1].starts_at) - Date.parse(events()[0].ends_at)).toBeGreaterThanOrEqual(4 * 864e5);
	const box = await createOrder({ flash: { device: 'NUC' } }, { email: 'b@example.org', name: '', lang: 'de' });
	await simulatePayment(box.order);
	expect(events()).toHaveLength(3);
	await bookOrder(box.order.id);
	await bookOrder(box.order.id);
	expect(events()).toHaveLength(5);
	const sorted = events();
	for (let i = 1; i < sorted.length; i++) expect(sorted[i].starts_at >= sorted[i - 1].ends_at).toBe(true);
});
test('RustiCal: reads both calendars, writes with Basic auth, reports a refused login', async () => {
	fresh({ PLATFORM_MODE: 'prod', RUSTICAL_URL: 'https://cal.example.org/', RUSTICAL_USERNAME: 'damo', RUSTICAL_PASSWORD: 'app-token' });
	const calls: any[] = [];
	const event = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:1\r\nSUMMARY:A &amp; B\r\nDTSTART:20270105T170000Z\r\nDTEND:20270105T180000Z\r\nEND:VEVENT\r\nEND:VCALENDAR';
	let status = 207;
	vi.stubGlobal('fetch', async (url: string, init: any) => {
		calls.push([init.method, url, init.headers.authorization, init.body]);
		return new Response(`<multistatus xmlns="DAV:"><response><propstat><prop><calendar-data xmlns="urn:ietf:params:xml:ns:caldav">${event}</calendar-data></prop></propstat></response></multistatus>`, { status });
	});
	const c = new RustiCalProvider();
	expect(await c.busy(D('2027-01-01T00:00:00Z'), D('2027-02-01T00:00:00Z'))).toHaveLength(2);
	expect(calls[0].slice(0, 3)).toEqual(['REPORT', 'https://cal.example.org/caldav/principal/damo/personal/', `Basic ${btoa('damo:app-token')}`]);
	expect(calls[0][3]).toContain('<C:time-range start="20270101T000000Z" end="20270201T000000Z"/>');
	await c.put({ uid: 'x@heimcloud', title: 'T', description: '', start: D('2027-01-05T17:00:00Z'), end: D('2027-01-05T18:00:00Z') });
	expect(calls[2].slice(0, 2)).toEqual(['PUT', 'https://cal.example.org/caldav/principal/damo/heimcloud/x%40heimcloud.ics']);
	status = 401;
	await expect(c.test()).rejects.toThrow(/app token/);
	expect(calendarData('<C:calendar-data><![CDATA[BEGIN:X & Y]]></C:calendar-data>')).toEqual(['BEGIN:X & Y']);
});
test('provider formats: Hosttech DNS and WSDL, Migadu records', () => {
	expect(toHosttech({ type: 'MX', name: '@', value: 'mx.example.net.', priority: 20 })).toEqual({ type: 'MX', ttl: 3600, comment: 'heimcloud', ownername: '', name: 'mx.example.net', pref: 20 });
	expect(toHosttech({ type: 'A', name: '*', value: '192.0.2.1' })).toMatchObject({ name: '*', ipv4: '192.0.2.1' });
	const w = parseWsdl('<definitions targetNamespace="urn:x"><message name="regIn"><part name="domain" type="xsd:string"/><part name="years" type="xsd:int"/></message><portType name="P"><operation name="registerDomain"><input message="tns:regIn"/><output message="tns:regOut"/></operation></portType><service><port><soap:address location="https://h/api"/></port></service></definitions>', 'https://h/api?wsdl');
	expect(w).toMatchObject({ endpoint: 'https://h/api', ns: 'urn:x' });
	expect(w.ops.get('registerDomain')).toEqual(['domain', 'years']);
	expect(migaduRecords({ domain_name: 'a.ch', mx_records: [{ name: 'a.ch', type: 'MX', priority: 10, value: 'aspmx1.migadu.com' }], spf: { name: 'a.ch', type: 'TXT', value: 'v=spf1' }, dkim: [{ name: 'key1._domainkey.a.ch', type: 'CNAME', value: 'x.migadu.com.' }] })).toEqual([
		{ type: 'MX', name: '@', value: 'aspmx1.migadu.com', priority: 10 }, { type: 'TXT', name: '@', value: 'v=spf1' }, { type: 'CNAME', name: 'key1._domainkey', value: 'x.migadu.com' }
	]);
});
