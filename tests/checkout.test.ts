import { beforeEach, expect, test } from 'vitest';
import { cadenceOf, parseCart, priceCart, splitLines, splitTotals, type Cart } from '../src/lib/cart.ts';
import { BOX_FROM, HARDWARE, PLANS, STORAGE, type ExtraStorageId, type HardwareId, type PlanId } from '../src/lib/catalog.ts';
import { createOrder, orderById, orderLines, sessionParams, toLineItems } from '../src/lib/server/checkout.ts';
import { get, run } from '../src/lib/server/db.ts';
import { simulatePayment } from '../src/lib/server/dev.ts';
import { load as orderPage } from '../src/routes/admin/orders/[id]/+page.server.ts';
import { load as welcome } from '../src/routes/admin/orders/[id]/welcome/+page.server.ts';
import { fresh, member } from './setup.ts';

beforeEach(() => void fresh());

function* hardware(): Generator<Cart['hardware']> {
	yield undefined;
	for (const base of Object.keys(HARDWARE) as HardwareId[]) {
		const spec = HARDWARE[base];
		for (const storage of spec.storage) {
			yield { base, storage };
			if (spec.bays > 1 && storage !== 'own')
				for (const storage2 of spec.storage) if (storage2 !== 'own') yield { base, storage, storage2: storage2 as ExtraStorageId };
		}
	}
}
/** Every choice per service, "none" included. */
const planSets: PlanId[][] = (['streamproxy', 'llm', 'vpn', 'backup', 'mail'] as const).reduce<PlanId[][]>((sets, svc) => {
	const options = (Object.keys(PLANS) as PlanId[]).filter((p) => PLANS[p].service === svc);
	return sets.flatMap((s) => [s, ...options.map((o) => [...s, o])]);
}, [[]]);

test('every cart combination charges exactly the total, and no item is dropped', () => {
	let n = 0;
	for (const hw of hardware())
		for (const flash of [undefined, { device: 'NUC' }])
			for (const plans of planSets)
				for (const domains of [[], ['myfamily.io', 'meier.ch']])
					for (const topup of [undefined, 500, 1000] as const) {
						const cart: Cart = { hardware: hw, flash, plans, domains, renewals: [], topup };
						const { lines, total } = priceCart(cart);
						const items = toLineItems(lines, 'de');
						const sum = items.reduce((s, i) => s + i.price_data!.unit_amount! * i.quantity!, 0);
						if (sum !== total) throw new Error(`${JSON.stringify(cart)}: ${sum} != ${total}`);
						const expected = (hw ? (hw.storage2 ? 4 : 3) : 0) + (flash ? 1 : 0) + plans.length + domains.length + (topup ? 1 : 0);
						if (items.length !== expected) throw new Error(`${JSON.stringify(cart)}: ${items.length} items, expected ${expected}`);
						const split = splitTotals(lines);
						if (split.once + split.month + split.year !== total) throw new Error(`${JSON.stringify(cart)}: the split does not add up`);
						// Stripe rejects a session with two billing intervals.
						const intervals = new Set(items.flatMap((i) => i.price_data!.recurring?.interval ?? []));
						if (intervals.size > 1) throw new Error(`mixed intervals: ${JSON.stringify(cart)}`);
						if (items.filter((i) => i.price_data!.recurring).length > 20 || items.filter((i) => !i.price_data!.recurring).length > 20) throw new Error('too many items for Stripe');
						n++;
					}
	expect(n).toBe(46 * 2 * 180 * 2 * 3);
});
test('the total matches the published prices', () => {
	expect((['backup-250', 'backup-500', 'backup-1000', 'backup-2000'] as const).map((p) => priceCart(parseCart({ plans: [p] })).total)).toEqual([300, 500, 1000, 1900]);
	const cart = parseCart({ hardware: { base: 'zimablade8', storage: 'sata1' }, plans: ['vpn-year', 'llm-month'], domains: ['meier.ch'] });
	expect(priceCart(cart).total).toBe(21900 + 8900 + 1500 + 6000 + 500 + 1500);
	const dual = parseCart({ hardware: { base: 'zimablade8', storage: 'sata1', storage2: 'sata1' } });
	expect(priceCart(dual).lines.map((l) => l.sku)).toEqual(['hw-zimablade8', 'storage-sata1', 'storage2-sata1', 'ship-postpac']);
	expect(priceCart(dual).total).toBe(21900 + 8900 + 8900 + 1500);
	const restored = parseCart({ hardware: { base: 'zimablade8', storage: 'sata1', restore: true }, flash: { device: 'NUC', restore: true } });
	expect(priceCart(restored).lines.map((l) => l.sku)).toEqual(['hw-zimablade8', 'storage-sata1', 'hw-restore', 'ship-postpac', 'flash-service', 'flash-restore']);
	expect(priceCart(restored).total).toBe(21900 + 8900 + 4900 + 1500 + 8900 + 4900);
});
test('monthly and yearly together: the yearly item is charged now and labelled as first year', () => {
	const { lines } = priceCart(parseCart({ plans: ['streamproxy-year', 'llm-month'] }));
	const [proxy, llm] = toLineItems(lines, 'en');
	expect(proxy.price_data).toMatchObject({ unit_amount: 3000 });
	expect(proxy.price_data!.recurring).toBeUndefined();
	expect(proxy.price_data!.product_data!.name).toContain('first year, renews yearly');
	expect(llm.price_data!.recurring).toEqual({ interval: 'month' });
	expect(toLineItems(priceCart(parseCart({ plans: ['streamproxy-year', 'vpn-year'] })).lines, 'en').every((i) => i.price_data!.recurring?.interval === 'year')).toBe(true);
});
test('a cart from the browser cannot invent products, prices or impossible hardware', () => {
	expect(parseCart({ hardware: { base: 'minipc', storage: 'hdd8' }, plans: ['toString', 'llm-month', 'vpn-year', 'vpn-month'], domains: ['a b.ch', 'x.unknowntld', 'OK.ch'], topup: 1, total: 1 }))
		.toEqual({ plans: ['llm-month', 'vpn-month'], domains: ['ok.ch'], renewals: [] });
	expect(parseCart({ hardware: { base: 'zimablade8', storage: 'nvme1' } }).hardware).toBeUndefined();
	expect(parseCart({ hardware: { base: 'zimablade16', storage: 'sata1', storage2: 'nvme1' } }).hardware).toEqual({ base: 'zimablade16', storage: 'sata1' });
	expect(parseCart({ hardware: { base: 'zimablade8', storage: 'own', storage2: 'sata1', restore: true } }).hardware).toEqual({ base: 'zimablade8', storage: 'own' });
	expect(parseCart({ hardware: { base: 'minipc', storage: 'nvme1', storage2: 'nvme1' } }).hardware).toEqual({ base: 'minipc', storage: 'nvme1' });
	expect(parseCart(null).plans).toEqual([]);
});
test('session parameters for one-time and subscription carts', async () => {
	const kit = await createOrder({ hardware: { base: 'minipc', storage: 'own' } }, { email: 'a@example.org', name: 'A', lang: 'de' });
	const p = sessionParams(kit.order, kit.member);
	expect(p).toMatchObject({ mode: 'payment', customer_creation: 'always', customer_email: 'a@example.org', metadata: { order_id: kit.order.id }, shipping_address_collection: { allowed_countries: ['CH', 'LI'] } });
	expect(p).not.toHaveProperty('payment_method_types');
	const club = await createOrder({ hardware: { base: 'minipc', storage: 'own' }, plans: ['llm-month'] }, { email: 'b@example.org', name: 'B', lang: 'en' });
	const s = sessionParams(club.order, club.member);
	expect(s).toMatchObject({ mode: 'subscription', subscription_data: { metadata: { order_id: club.order.id } } });
	expect(s).not.toHaveProperty('customer_creation');
	expect(s).not.toHaveProperty('invoice_creation');
	expect(s.line_items).toHaveLength(4);
	expect(s).not.toHaveProperty('custom_text');
});
test('one-time, monthly and yearly amounts are split, and a domain counts as yearly', () => {
	const { lines, total } = priceCart(parseCart({ hardware: { base: 'zimablade8', storage: 'sata1' }, plans: ['streamproxy-year', 'llm-month'], domains: ['meier.ch'] }));
	expect(splitTotals(lines)).toEqual({ once: 32300, month: 500, year: 4500 });
	expect(total).toBe(37300);
	expect(splitLines(lines).once.map((l) => l.sku)).toEqual(['hw-zimablade8', 'storage-sata1', 'ship-postpac']);
	expect(splitLines(lines).year.map((l) => l.sku)).toEqual(['streamproxy-year', 'domain-meier.ch']);
	expect(priceCart(parseCart({ flash: { device: 'NUC' }, renewals: ['meier.ch'], topup: 500 })).lines.map(cadenceOf)).toEqual(['once', 'year', 'once']);
});
test('hardware, monthly and yearly in one order: one interval at Stripe, and the buyer reads both renewals', async () => {
	const { order, member } = await createOrder({ hardware: { base: 'zimablade8', storage: 'sata1' }, plans: ['streamproxy-year', 'llm-month'], domains: ['meier-muster.li'] }, { email: 'a@example.org', name: 'A', lang: 'de' });
	const p = sessionParams(order, member);
	expect(p.mode).toBe('subscription');
	expect(p.line_items!.flatMap((i) => i.price_data!.recurring?.interval ?? [])).toEqual(['month']);
	expect(p.line_items!.reduce((s, i) => s + i.price_data!.unit_amount!, 0)).toBe(order.total);
	// The domain (CHF 15.00) is not in the yearly amount: it never renews on its own.
	expect(p.custom_text!.submit).toEqual({ message: 'Nach der ersten Zahlung: CHF 5.00 pro Monat und CHF 30.00 pro Jahr, bis du kündigst.' });
});
test('an old cart or order with a placement still opens', () => {
	expect(parseCart({ hardware: { base: 'zimablade8', storage: 'sata1', mount: 'rack1u' } }).hardware).toEqual({ base: 'zimablade8', storage: 'sata1' });
	const line = (sku: string, amount: number) => ({ sku, category: 'hardware', name: { de: sku, en: sku }, amount });
	const shown = (mount: ReturnType<typeof line>) => orderLines({ lines: JSON.stringify([line('hw-zimaboard', 29900), mount]) }).map((l) => l.sku);
	expect(shown(line('mount-desk', 0))).toEqual(['hw-zimaboard']);
	expect(shown(line('mount-rack1u', 4900))).toEqual(['hw-zimaboard', 'mount-rack1u']);
});
test('the starting price is the cheapest box that comes with Neo', () => {
	const ready = [...hardware()].flatMap((hw) => (hw && hw.storage !== 'own' ? [HARDWARE[hw.base].price + STORAGE[hw.storage].price + (hw.storage2 ? STORAGE[hw.storage2].price : 0)] : []));
	expect(BOX_FROM).toBe(30800);
	expect(Math.min(...ready)).toBe(BOX_FROM);
});
test('an order for a box we no longer sell still opens and gets paid; an old cart only loses that box', async () => {
	expect(parseCart({ hardware: { base: 'zimaboard', storage: 'nvme1' }, plans: ['vpn-year'] })).toEqual({ plans: ['vpn-year'], domains: [], renewals: [] });
	const { order } = await createOrder({ hardware: { base: 'zimablade8', storage: 'sata1' } }, { email: 'a@example.org', name: 'A', lang: 'de' });
	const old = { de: 'ZimaBoard 832 Kit', en: 'ZimaBoard 832 Kit' };
	run('UPDATE orders SET cart = ?, lines = ?, total = 29900 WHERE id = ?', JSON.stringify({ hardware: { base: 'zimaboard', storage: 'nvme1' }, plans: [], domains: [], renewals: [] }),
		JSON.stringify([{ sku: 'hw-zimaboard', category: 'hardware', name: old, amount: 29900 }]), order.id);
	const saved = orderById(order.id)!;
	expect(sessionParams(saved, member('a@example.org'))).toHaveProperty('shipping_address_collection');
	await simulatePayment(saved);
	expect(get('SELECT status FROM orders WHERE id = ?', order.id)).toEqual({ status: 'paid' });
	expect(((await orderPage({ params: { id: order.id } } as never)) as { order: { lines: object[] } }).order.lines).toMatchObject([{ name: old, amount: 29900 }]);
});
test('the welcome sheet knows a box that ships without a drive', async () => {
	const sheet = async (storage: string) => {
		const { order } = await createOrder({ hardware: { base: 'zimablade16', storage } }, { email: 'a@example.org', name: 'A', lang: 'de' });
		return welcome({ params: { id: order.id } } as never);
	};
	expect(await sheet('own')).toMatchObject({ hardwareOnly: true });
	expect(await sheet('hdd4')).toMatchObject({ hardwareOnly: false });
});
test('refuses an empty cart, a second subscription and a taken domain', async () => {
	const buyer = { email: 'mia@example.org', name: '', lang: 'de' as const };
	await expect(createOrder({}, buyer)).rejects.toThrow('empty');
	await expect(createOrder({ topup: 500 }, buyer)).rejects.toThrow('needs_llm');
	member('mia@example.org', ['vpn-year']);
	await expect(createOrder({ plans: ['vpn-month'] }, buyer)).rejects.toThrow('duplicate');
	await expect(createOrder({ domains: ['google.ch'] }, buyer)).rejects.toThrow('domain_taken');
});
