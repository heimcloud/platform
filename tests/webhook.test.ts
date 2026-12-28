import Stripe from 'stripe';
import { beforeEach, expect, test } from 'vitest';
import { createOrder, orderById } from '../src/lib/server/checkout.ts';
import { all, get, run } from '../src/lib/server/db.ts';
import { simulatePayment } from '../src/lib/server/dev.ts';
import { listJobs, runJobs } from '../src/lib/server/jobs.ts';
import { yearReport } from '../src/lib/server/ledger.ts';
import { entitlements, memberById } from '../src/lib/server/members.ts';
import { addExternalDomain, dnsOf, domainsOf } from '../src/lib/server/provision.ts';
import { sweep } from '../src/lib/server/schedule.ts';
import { handleEvent, type StripeEvent } from '../src/lib/server/webhook.ts';
import { fresh, member } from './setup.ts';

beforeEach(() => void fresh());
const T = Math.floor(Date.UTC(2027, 2, 1, 12) / 1000);
const ev = (id: string, type: string, object: object): StripeEvent => ({ id, type, created: T, data: { object } });
const paid = (order: { id: string; total: number }, extra: object = {}) =>
	ev(`evt_${order.id}`, 'checkout.session.completed', { id: `cs_${order.id}`, metadata: { order_id: order.id }, payment_status: 'paid', amount_total: order.total, payment_intent: `pi_${order.id}`, customer: `cus_${order.id}`, subscription: null, ...extra });
const buyer = { email: 'mia@example.org', name: 'Mia', lang: 'de' as const };
const ledger = () => all("SELECT category, amount FROM ledger_entries ORDER BY id");

test('the same event twice, also at the same time, books and provisions once', async () => {
	const { order } = await createOrder({ hardware: { base: 'zimablade8', storage: 'nvme1' }, plans: ['llm-month'], domains: ['meier-muster.li'] }, buyer);
	const e = paid(order, { subscription: 'sub_1' });
	const results = await Promise.all([handleEvent(e), handleEvent(e)]);
	expect(results.sort()).toEqual(['duplicate', 'processed']);
	expect(await handleEvent(e)).toBe('duplicate');
	// A second event for the same session must not pay the order again either.
	await handleEvent({ ...e, id: 'evt_other', type: 'checkout.session.async_payment_succeeded' });
	await runJobs();
	expect(ledger()).toEqual([
		{ category: 'hardware', amount: 30800 }, { category: 'shipping', amount: 1500 }, { category: 'service', amount: 500 }, { category: 'domain', amount: 1500 },
		{ category: 'stripe_fee', amount: Math.round(order.total * 0.029) + 30 }, { category: 'domain_cost', amount: 900 }
	]);
	const r = yearReport('2027');
	expect(r.incomeTotal).toBe(order.total);
	expect(entitlements(order.member_id)).toHaveLength(1);
	expect(orderById(order.id)!.status).toBe('paid');
	expect(memberById(order.member_id)!.stripe_customer_id).toBe(`cus_${order.id}`);
	expect(get("SELECT COUNT(*) AS n FROM calendar_events")).toEqual({ n: 3 });
});
test('an unpaid session waits for the money', async () => {
	const { order } = await createOrder({ flash: { device: 'NUC' } }, buyer);
	await handleEvent(paid(order, { payment_status: 'unpaid' }));
	expect(orderById(order.id)!.status).toBe('pending');
	expect(ledger()).toEqual([]);
	await handleEvent({ ...paid(order), id: 'evt_later', type: 'checkout.session.async_payment_succeeded' });
	expect(orderById(order.id)!.status).toBe('awaiting_parcel');
	expect(get<{ link: string }>('SELECT link FROM outbox')!.link).toMatch(new RegExp(`/orders/${order.id}/rma\\?key=`));
});
test('renewals are booked, the first invoice is not booked twice', async () => {
	const { order } = await createOrder({ plans: ['llm-month'] }, buyer);
	await handleEvent(paid(order, { subscription: 'sub_1' }));
	const inv = (id: string, reason: string) => ev(`evt_${id}`, 'invoice.paid', { id, number: id, billing_reason: reason, amount_paid: 500, customer_email: buyer.email, parent: { subscription_details: { subscription: 'sub_1' } }, lines: { data: [{ id: 'il_1', amount: 500, description: 'LLM' }] } });
	await handleEvent(inv('in_1', 'subscription_create'));
	expect(ledger()).toHaveLength(2);
	await handleEvent(ev('evt_f', 'invoice.payment_failed', { id: 'in_2', parent: { subscription_details: { subscription: 'sub_1' } } }));
	expect(entitlements(order.member_id)[0].status).toBe('past_due');
	await handleEvent(inv('in_2', 'subscription_cycle'));
	expect(ledger().slice(2)).toEqual([{ category: 'service', amount: 500 }, { category: 'stripe_fee', amount: 45 }]);
	expect(entitlements(order.member_id)[0].status).toBe('active');
});
test('partial refunds add up and lower the income', async () => {
	const { order } = await createOrder({ flash: { device: '' } }, buyer);
	await handleEvent(paid(order));
	const refund = (id: string, total: number) => ev(id, 'charge.refunded', { id: 'ch_1', payment_intent: `pi_${order.id}`, amount_refunded: total });
	await handleEvent(refund('evt_r1', 2000));
	await handleEvent(refund('evt_r2', 8900));
	await handleEvent(refund('evt_r3', 8900));
	expect(ledger().slice(2)).toEqual([{ category: 'refund', amount: -2000 }, { category: 'refund', amount: -6900 }]);
	expect(yearReport('2027').incomeTotal).toBe(0);
	expect(orderById(order.id)!.status).toBe('refunded');
});
test('a cancelled subscription ends its services, and backups are deleted after 30 days', async () => {
	const { order } = await createOrder({ plans: ['backup-250', 'streamproxy-year'] }, buyer);
	await handleEvent(paid(order, { subscription: 'sub_1' }));
	await runJobs();
	const end = T + 86400;
	await handleEvent(ev('evt_u', 'customer.subscription.updated', { id: 'sub_1', status: 'active', cancel_at_period_end: true, items: { data: [{ current_period_end: end }] } }));
	const e = () => entitlements(order.member_id).map((x) => `${x.service}:${x.status}`).sort();
	// The yearly tunnel is paid for a year and does not depend on this subscription.
	expect(e()).toEqual(['backup:cancelling', 'streamproxy:active']);
	await handleEvent(ev('evt_d', 'customer.subscription.deleted', { id: 'sub_1' }));
	expect(e()).toEqual(['streamproxy:active']);
	const job = listJobs(['queued']).find((j) => j.kind === 'backup.delete')!;
	expect(Math.round((Date.parse(job.run_after) - Date.now()) / 864e5)).toBe(30);
});
test('paying for the same service twice keeps one and tells an admin', async () => {
	const a = await createOrder({ plans: ['llm-month'] }, buyer);
	const b = await createOrder({ plans: ['llm-month'] }, buyer);
	await handleEvent(paid(a.order, { subscription: 'sub_a' }));
	await handleEvent({ ...paid(b.order, { subscription: 'sub_b' }) });
	await runJobs();
	expect(entitlements(a.member.id)).toHaveLength(1);
	expect(listJobs(['action'])[0].message).toContain('sub_b');
});
test('a cancelled service without Stripe ends when its paid time is over', async () => {
	const m = member('x@example.org', ['mail-month']);
	run("UPDATE entitlements SET status = 'cancelling', period_end = '2026-01-01T00:00:00.000Z' WHERE member_id = ?", m.id);
	await sweep();
	expect(entitlements(m.id)).toEqual([]);
});
test('the simulator writes DNS for every edge server, IPv6 included', async () => {
	fresh({ EDGE_SERVERS_JSON: JSON.stringify([{ id: 'neohq', host: '192.0.2.1', ipv4: '192.0.2.1', port: 2223 }, { id: 'edge-2', host: 'edge2.example.net', ipv4: '192.0.2.2', ipv6: '2001:db8::2', port: 2223 }]) });
	const { order } = await createOrder({ plans: ['streamproxy-year'], domains: ['meier-muster.li'] }, buyer);
	await simulatePayment(order);
	expect(dnsOf('meier-muster.li').map((r) => `${r.type} ${r.name} ${r.value}`)).toEqual([
		'A * 192.0.2.1', 'A * 192.0.2.2', 'A @ 192.0.2.1', 'A @ 192.0.2.2', 'AAAA * 2001:db8::2', 'AAAA @ 2001:db8::2'
	]);
});
test('a domain the buyer brings along is connected once the order is paid', async () => {
	const { order } = await createOrder({ plans: ['streamproxy-year'], existingDomain: 'https://www.MeineFamilie.ch/' }, buyer);
	expect(order.total).toBe(3000);
	expect(domainsOf(order.member_id)).toEqual([]);
	await simulatePayment(order);
	expect(domainsOf(order.member_id)).toMatchObject([{ name: 'meinefamilie.ch', kind: 'external', status: 'active', is_primary: 1 }]);
	expect(dnsOf('meinefamilie.ch').length).toBeGreaterThan(0);
	expect(listJobs(['action'])).toEqual([]);
});
test('a domain that another member already uses here goes to an admin', async () => {
	const other = member('x@example.org');
	addExternalDomain(other.id, 'meinefamilie.ch');
	const { order } = await createOrder({ plans: ['streamproxy-year'], existingDomain: 'meinefamilie.ch' }, buyer);
	await simulatePayment(order);
	expect(orderById(order.id)!.status).toBe('completed');
	expect(domainsOf(order.member_id)).toEqual([]);
	expect(listJobs(['action'])[0].message).toContain('meinefamilie.ch');
});
test('signatures: a real one passes, a forged one does not', () => {
	const s = new Stripe('sk_test_x');
	const payload = JSON.stringify({ id: 'evt_1', type: 'x', data: { object: {} } });
	const header = s.webhooks.generateTestHeaderString({ payload, secret: 'whsec_a' });
	expect(s.webhooks.constructEvent(payload, header, 'whsec_a').id).toBe('evt_1');
	expect(() => s.webhooks.constructEvent(payload, header, 'whsec_b')).toThrow();
});
