import { beforeEach, expect, test } from 'vitest';
import { parseCart, priceCart, type Cart } from '../src/lib/cart.ts';
import { HARDWARE, MOUNTS, PLANS, type HardwareId, type MountId, type PlanId } from '../src/lib/catalog.ts';
import { createOrder, sessionParams, toLineItems } from '../src/lib/server/checkout.ts';
import { fresh, member } from './setup.ts';

beforeEach(() => void fresh());

function* hardware(): Generator<Cart['hardware']> {
	yield undefined;
	for (const base of Object.keys(HARDWARE) as HardwareId[])
		for (const storage of HARDWARE[base].storage) for (const mount of Object.keys(MOUNTS) as MountId[]) yield { base, storage, mount };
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
						const expected = (hw ? 4 : 0) + (flash ? 1 : 0) + plans.length + domains.length + (topup ? 1 : 0);
						if (items.length !== expected) throw new Error(`${JSON.stringify(cart)}: ${items.length} items, expected ${expected}`);
						// Stripe rejects a session with two billing intervals.
						const intervals = new Set(items.flatMap((i) => i.price_data!.recurring?.interval ?? []));
						if (intervals.size > 1) throw new Error(`mixed intervals: ${JSON.stringify(cart)}`);
						if (items.filter((i) => i.price_data!.recurring).length > 20 || items.filter((i) => !i.price_data!.recurring).length > 20) throw new Error('too many items for Stripe');
						n++;
					}
	expect(n).toBe(40 * 2 * 144 * 2 * 3);
});
test('the total matches the published prices', () => {
	const cart = parseCart({ hardware: { base: 'zimaboard', storage: 'nvme1', mount: 'minirack' }, plans: ['vpn-year', 'llm-month'], domains: ['meier.ch'] });
	expect(priceCart(cart).total).toBe(29900 + 8900 + 2900 + 1500 + 6000 + 500 + 1500);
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
	expect(parseCart({ hardware: { base: 'minipc', storage: 'hdd8', mount: 'desk' }, plans: ['toString', 'llm-month', 'vpn-year', 'vpn-month'], domains: ['a b.ch', 'x.unknowntld', 'OK.ch'], topup: 1, total: 1 }))
		.toEqual({ plans: ['llm-month', 'vpn-month'], domains: ['ok.ch'], renewals: [] });
	expect(parseCart(null).plans).toEqual([]);
});
test('session parameters for one-time and subscription carts', async () => {
	const kit = await createOrder({ hardware: { base: 'minipc', storage: 'own', mount: 'desk' } }, { email: 'a@example.org', name: 'A', lang: 'de' });
	const p = sessionParams(kit.order, kit.member);
	expect(p).toMatchObject({ mode: 'payment', customer_creation: 'always', customer_email: 'a@example.org', metadata: { order_id: kit.order.id }, shipping_address_collection: { allowed_countries: ['CH', 'LI'] } });
	expect(p).not.toHaveProperty('payment_method_types');
	const club = await createOrder({ hardware: { base: 'minipc', storage: 'own', mount: 'desk' }, plans: ['llm-month'] }, { email: 'b@example.org', name: 'B', lang: 'en' });
	const s = sessionParams(club.order, club.member);
	expect(s).toMatchObject({ mode: 'subscription', subscription_data: { metadata: { order_id: club.order.id } } });
	expect(s).not.toHaveProperty('customer_creation');
	expect(s).not.toHaveProperty('invoice_creation');
	expect(s.line_items).toHaveLength(5);
});
test('refuses an empty cart, a second subscription and a taken domain', async () => {
	const buyer = { email: 'mia@example.org', name: '', lang: 'de' as const };
	await expect(createOrder({}, buyer)).rejects.toThrow('empty');
	await expect(createOrder({ topup: 500 }, buyer)).rejects.toThrow('needs_llm');
	member('mia@example.org', ['vpn-year']);
	await expect(createOrder({ plans: ['vpn-month'] }, buyer)).rejects.toThrow('duplicate');
	await expect(createOrder({ domains: ['google.ch'] }, buyer)).rejects.toThrow('domain_taken');
});
