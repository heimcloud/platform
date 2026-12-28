import Stripe from 'stripe';
import { needsShipping, parseCart, priceCart, sum, type Cart, type Line } from '#lib/cart.ts';
import { plan, type Lang, type PlanId } from '#lib/catalog.ts';
import { dict } from '#lib/i18n.ts';
import { chf } from '#lib/money.ts';
import { config, isDev } from './config.ts';
import { code, same, token } from './crypto.ts';
import { all, get, run, tx } from './db.ts';
import { feature } from './log.ts';
import { ensureMember, entitled, type Member } from './members.ts';
import { registrar } from './providers/index.ts';
import { now } from './time.ts';

export interface Order {
	id: string; member_id: string; kind: 'kit' | 'mail-in' | 'digital'; status: string; total: number; cart: string; lines: string; lang: Lang; access_key: string;
	ship_to: string | null; stripe_session_id: string | null; stripe_payment_intent: string | null; refunded: number; tracking: string | null; created_at: string; paid_at: string | null; shipped_at: string | null;
}

let client: Stripe | null = null;
let clientKey = '';
export function stripe(): Stripe | null {
	const { secretKey } = config().stripe;
	if (!secretKey) return null;
	if (!client || clientKey !== secretKey) {
		client = new Stripe(secretKey, { maxNetworkRetries: 2, timeout: 20000, appInfo: { name: 'heimcloud-platform' } });
		clientKey = secretKey;
	}
	return client;
}

/**
 * Stripe Checkout cannot mix monthly and yearly prices in one session
 * (docs.stripe.com/billing/subscriptions/mixed-interval). When a cart has both,
 * the monthly items are the subscription and each yearly item is charged as a
 * one-time first year. After payment a job starts its renewal one year later.
 * Every line is always charged: the sum equals the total the buyer saw.
 */
export function deferredYearly(lines: Line[]): Line[] {
	return lines.some((l) => l.interval === 'month') ? lines.filter((l) => l.interval === 'year') : [];
}
export function toLineItems(lines: Line[], lang: Lang): Stripe.Checkout.SessionCreateParams.LineItem[] {
	const deferred = new Set(deferredYearly(lines));
	return lines.map((l) => ({
		quantity: 1,
		price_data: {
			currency: 'chf',
			unit_amount: l.amount,
			product_data: {
				name: l.name[lang] + (deferred.has(l) ? (lang === 'de' ? ' (1. Jahr, verlängert sich jährlich)' : ' (first year, renews yearly)') : ''),
				metadata: { sku: l.sku }
			},
			...(l.interval && !deferred.has(l) ? { recurring: { interval: l.interval } } : {})
		}
	}));
}

export function sessionParams(order: Order, member: Member): Stripe.Checkout.SessionCreateParams {
	const lines = JSON.parse(order.lines) as Line[];
	const metadata = { order_id: order.id, member_id: member.id };
	const subscription = lines.some((l) => l.interval);
	const later = deferredYearly(lines);
	const site = config().siteUrl;
	return {
		mode: subscription ? 'subscription' : 'payment',
		// No payment method list: Stripe then offers what is switched on in the
		// dashboard and fits the cart (TWINT, cards, Apple Pay, Google Pay).
		line_items: toLineItems(lines, order.lang),
		locale: order.lang,
		client_reference_id: order.id,
		metadata,
		...(member.stripe_customer_id ? { customer: member.stripe_customer_id } : { customer_email: member.email }),
		...(subscription
			? { subscription_data: { metadata } }
			: { payment_intent_data: { metadata }, ...(member.stripe_customer_id ? {} : { customer_creation: 'always' as const }), invoice_creation: { enabled: true, invoice_data: { metadata } } }),
		...(needsShipping(JSON.parse(order.cart)) ? { shipping_address_collection: { allowed_countries: ['CH', 'LI'] }, phone_number_collection: { enabled: true } } : {}),
		...(member.stripe_customer_id && needsShipping(JSON.parse(order.cart)) ? { customer_update: { shipping: 'auto' as const } } : {}),
		// Stripe names only the monthly price as recurring, so the yearly one is said here.
		...(later.length ? { custom_text: { submit: { message: dict[order.lang].checkout.recur(chf(sum(lines.filter((l) => l.interval === 'month'))), chf(sum(later))) } } } : {}),
		success_url: `${site}/orders/${order.id}?key=${order.access_key}&paid=1`,
		cancel_url: `${site}/checkout`
	};
}

export class CheckoutError extends Error {
	reason: 'empty' | 'duplicate' | 'domain_taken' | 'stripe_missing' | 'stripe_failed' | 'needs_llm';
	detail: string;
	constructor(reason: CheckoutError['reason'], detail = '') {
		super(`${reason} ${detail}`.trim());
		this.reason = reason;
		this.detail = detail;
	}
}

export async function createOrder(rawCart: unknown, buyer: { email: string; name: string; lang: Lang }): Promise<{ order: Order; member: Member }> {
	const cart: Cart = parseCart(rawCart);
	const { lines, total } = priceCart(cart);
	if (!lines.length) throw new CheckoutError('empty');
	const existing = get<Member>('SELECT * FROM members WHERE email = ?', buyer.email);
	for (const p of cart.plans) {
		// Two live subscriptions for one service would bill twice.
		if (existing && entitled(existing.id, plan(p as PlanId).service)) throw new CheckoutError('duplicate', plan(p as PlanId).name[buyer.lang]);
	}
	if (cart.topup && !(existing && entitled(existing.id, 'llm')) && !cart.plans.includes('llm-month')) throw new CheckoutError('needs_llm');
	if (cart.domains.length) {
		const taken = (await registrar().check(cart.domains)).find((a) => a.status === 'taken');
		if (taken) throw new CheckoutError('domain_taken', taken.domain);
	}
	return tx(() => {
		const member = ensureMember(buyer.email, buyer.name, buyer.lang);
		const id = `HC-${now().slice(2, 4)}-${code(6)}`;
		run('INSERT INTO orders (id, member_id, kind, status, total, cart, lines, lang, access_key, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
			id, member.id, cart.hardware ? 'kit' : cart.flash ? 'mail-in' : 'digital', 'pending', total, JSON.stringify(cart), JSON.stringify(lines), buyer.lang, token('', 18), now());
		return { order: orderById(id)!, member };
	});
}

/** Opens Stripe Checkout for an order and returns the address to send the buyer to. */
export async function openCheckout(order: Order, member: Member): Promise<string> {
	const s = stripe();
	if (!s) throw new CheckoutError('stripe_missing');
	try {
		const session = await s.checkout.sessions.create(sessionParams(order, member), { idempotencyKey: `order-${order.id}` });
		run('UPDATE orders SET stripe_session_id = ? WHERE id = ?', session.id, order.id);
		feature('checkout_started');
		return session.url!;
	} catch (e) {
		throw new CheckoutError('stripe_failed', (e as Error).message);
	}
}
export const checkoutOpen = () => !!config().stripe.secretKey || isDev();

/** The lines to show for an order. Early orders have a free "placement" line that is no longer sold; a paid one stays, so the total adds up. */
export const orderLines = (o: Pick<Order, 'lines'>) => (JSON.parse(o.lines) as Line[]).filter((l) => l.amount || !l.sku.startsWith('mount-'));

export const orderById = (id: string) => get<Order>('SELECT * FROM orders WHERE id = ?', id);
export const ordersOf = (memberId: string) => all<Order>("SELECT * FROM orders WHERE member_id = ? AND status <> 'pending' ORDER BY created_at DESC", memberId);
export const orderEvents = (id: string) => all<{ status: string; note: string; created_at: string }>('SELECT status, note, created_at FROM order_events WHERE order_id = ? ORDER BY id', id);
export function setOrderStatus(id: string, status: string, note = '') {
	run('UPDATE orders SET status = ? WHERE id = ?', status, id);
	run('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)', id, status, note, now());
}
/** Forward steps per kind of order; the admin board and the member's timeline follow them. */
export const FLOW: Record<Order['kind'], string[]> = {
	kit: ['paid', 'parts_ordered', 'assembling', 'shipped', 'completed'],
	'mail-in': ['awaiting_parcel', 'received', 'flashing', 'shipped', 'completed'],
	digital: ['completed']
};
/** The order, when the visitor has its private link or is signed in as its buyer. */
export function visibleOrder(id: string, key: string | null, member: Member | null): Order | null {
	const o = orderById(id);
	return o && ((key && same(key, o.access_key)) || member?.id === o.member_id) ? o : null;
}
/** Where the parcel goes, one line per row. */
export function shipTo(o: Order): string[] {
	const a = o.ship_to && JSON.parse(o.ship_to);
	return a ? [a.name, a.line1, a.line2, `${a.postal_code ?? ''} ${a.city ?? ''}`.trim(), a.country === 'CH' ? '' : a.country].filter(Boolean) : [];
}
