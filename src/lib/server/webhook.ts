import type Stripe from 'stripe';
import type { Cart, Line } from '#lib/cart.ts';
import { chf } from '#lib/money.ts';
import { plan, type PlanId } from '#lib/catalog.ts';
import { deferredYearly, orderById, setOrderStatus, stripe, type Order } from './checkout.ts';
import { config } from './config.ts';
import { all, get, run, tx } from './db.ts';
import { enqueue, runJobs } from './jobs.ts';
import { book, estimateFee } from './ledger.ts';
import { feature, logger } from './log.ts';
import { mails, send } from './mail.ts';
import { memberById } from './members.ts';
import { currentMonth, nextPeriod, now, zurichDate } from './time.ts';
import { addExternalDomain, endEntitlement, startEntitlement } from './provision.ts';

const log = logger('stripe');
export interface StripeEvent { id: string; type: string; created: number; data: { object: any } }
/** Facts fetched from Stripe before the database transaction starts. */
interface Extra { fee?: number; items?: Record<string, string>; periodEnd?: string }

const idOf = (v: any): string | null => (typeof v === 'string' ? v : (v?.id ?? null));
const iso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);
const eventDate = (e: StripeEvent) => zurichDate(new Date(e.created * 1000));

async function feeOfIntent(s: Stripe, intent: string | null): Promise<number | undefined> {
	if (!intent) return;
	const pi = await s.paymentIntents.retrieve(intent, { expand: ['latest_charge.balance_transaction'] });
	const bt = (pi.latest_charge as any)?.balance_transaction;
	return bt && typeof bt === 'object' && bt.currency === 'chf' ? bt.fee : undefined;
}
async function intentOfInvoice(s: Stripe, invoice: string): Promise<string | null> {
	const pays = await s.invoicePayments.list({ invoice, limit: 1 });
	return idOf((pays.data[0]?.payment as any)?.payment_intent);
}
async function enrich(e: StripeEvent): Promise<Extra> {
	const s = stripe();
	if (!s) return {};
	const o = e.data.object;
	const extra: Extra = {};
	try {
		if (e.type.startsWith('checkout.session.')) {
			const invoice = idOf(o.invoice);
			extra.fee = await feeOfIntent(s, idOf(o.payment_intent) ?? (invoice ? await intentOfInvoice(s, invoice) : null));
			const sub = idOf(o.subscription);
			if (sub) {
				const full = await s.subscriptions.retrieve(sub, { expand: ['items.data.price.product'] });
				extra.items = Object.fromEntries(full.items.data.map((i) => [(i.price.product as Stripe.Product).metadata?.sku ?? '', i.id]));
				extra.periodEnd = iso(full.items.data[0]?.current_period_end) ?? undefined;
			}
		} else if (e.type === 'invoice.paid' && o.amount_paid > 0) {
			extra.fee = await feeOfIntent(s, await intentOfInvoice(s, o.id));
		}
	} catch (err) {
		// The booking falls back to an estimate and is marked as one.
		log.warn('could not read details from Stripe', { event: 'stripe_enrich', type: e.type, err });
	}
	return extra;
}

export async function handleEvent(event: StripeEvent): Promise<'processed' | 'duplicate'> {
	const seen = () => get<{ status: string }>('SELECT status FROM webhook_events WHERE stripe_event_id = ?', event.id)?.status === 'processed';
	if (seen()) return 'duplicate';
	const extra = await enrich(event);
	const after: (() => Promise<unknown>)[] = [];
	try {
		const fresh = tx(() => {
			// Checked again inside the transaction: Stripe may deliver twice at once.
			if (seen()) return false;
			apply(event, extra, after);
			run(`INSERT INTO webhook_events (stripe_event_id, type, status, received_at) VALUES (?,?,'processed',?)
			     ON CONFLICT (stripe_event_id) DO UPDATE SET status = 'processed', error = NULL`, event.id, event.type, now());
			return true;
		});
		if (!fresh) return 'duplicate';
	} catch (e) {
		run(`INSERT INTO webhook_events (stripe_event_id, type, status, error, received_at) VALUES (?,?,'failed',?,?)
		     ON CONFLICT (stripe_event_id) DO UPDATE SET status = 'failed', error = excluded.error`, event.id, event.type, (e as Error).message, now());
		log.error('webhook failed', { type: event.type, err: e });
		throw e;
	}
	for (const f of after) await f().catch((err) => log.error('follow-up failed', { type: event.type, err }));
	void runJobs();
	return 'processed';
}

function apply(e: StripeEvent, extra: Extra, after: (() => Promise<unknown>)[]) {
	const o = e.data.object;
	switch (e.type) {
		case 'checkout.session.completed':
		case 'checkout.session.async_payment_succeeded': {
			// Slow payment methods complete the session first and pay later.
			if (o.payment_status === 'unpaid') return;
			const order = orderById(o.metadata?.order_id ?? o.client_reference_id ?? '');
			if (!order) return log.warn('paid session without an order', { session: o.id });
			if (order.status !== 'pending') return;
			payOrder(order, e, extra, after);
			after.push(async () => feature('order_paid'));
			return;
		}
		case 'customer.subscription.created':
		case 'customer.subscription.updated':
			return updateSubscription(o);
		case 'customer.subscription.deleted':
			for (const row of liveOf(o.id)) endEntitlement(row.id, after);
			return;
		case 'invoice.paid': {
			// The first invoice is part of the checkout, which is already in the books.
			if (o.billing_reason === 'subscription_create' || o.billing_reason === 'manual' || !(o.amount_paid > 0)) return;
			const sub = idOf(o.parent?.subscription_details?.subscription);
			const who = o.customer_email ?? '';
			for (const line of groupInvoice(o)) book({ date: eventDate(e), kind: 'income', category: 'service', description: `Abo-Rechnung ${o.number ?? o.id}: ${line.text}`, amount: line.amount, counterparty: who, source: 'stripe', ref: `invoice:${o.id}:${line.key}` });
			bookFee(e, `invoice:${o.id}`, o.amount_paid, extra.fee, `Rechnung ${o.number ?? o.id}`);
			if (sub) for (const row of liveOf(sub)) run("UPDATE entitlements SET status = 'active' WHERE id = ? AND status = 'past_due'", row.id);
			return;
		}
		case 'invoice.payment_failed': {
			const sub = idOf(o.parent?.subscription_details?.subscription);
			if (!sub) return;
			const rows = liveOf(sub);
			for (const row of rows) run("UPDATE entitlements SET status = 'past_due' WHERE id = ? AND status = 'active'", row.id);
			const m = rows[0] && memberById(rows[0].member_id);
			if (m) after.push(() => send({ to: m.email, ...mails.paymentFailed(m.lang), link: `${config().siteUrl}/account` }));
			return;
		}
		case 'charge.refunded': {
			// amount_refunded is a running total: book only what is new.
			const booked = -get<{ s: number }>("SELECT COALESCE(SUM(amount),0) AS s FROM ledger_entries WHERE source_ref LIKE ? || '%'", `refund:${o.id}:`)!.s;
			const delta = o.amount_refunded - booked;
			if (delta <= 0) return;
			const order = get<Order>('SELECT * FROM orders WHERE stripe_payment_intent = ?', idOf(o.payment_intent));
			book({ date: eventDate(e), kind: 'income', category: 'refund', description: `Rückerstattung${order ? ` ${order.id}` : ''}`, amount: -delta, counterparty: o.billing_details?.email ?? '', source: 'stripe', ref: `refund:${o.id}:${o.amount_refunded}` });
			if (order) {
				run('UPDATE orders SET refunded = refunded + ? WHERE id = ?', delta, order.id);
				if (order.refunded + delta >= order.total) setOrderStatus(order.id, 'refunded');
			}
			return;
		}
	}
}

const liveOf = (sub: string) => all<{ id: string; member_id: string; service: string }>("SELECT id, member_id, service FROM entitlements WHERE stripe_subscription_id = ? AND status <> 'ended'", sub);

function bookFee(e: StripeEvent, ref: string, amount: number, fee: number | undefined, what: string) {
	book({ date: eventDate(e), kind: 'expense', category: 'stripe_fee', description: `Stripe-Gebühr ${what}`, amount: fee ?? estimateFee(amount), counterparty: 'Stripe', source: 'stripe', ref: `fee:${ref}`, estimated: fee === undefined });
}
function groupInvoice(inv: any): { key: string; text: string; amount: number }[] {
	const lines = (inv.lines?.data ?? []) as any[];
	const sum = lines.reduce((s, l) => s + l.amount, 0);
	// Credits or truncated line lists: one booking with the amount really paid.
	if (!lines.length || sum !== inv.amount_paid || lines.some((l) => l.amount <= 0)) return [{ key: 'all', text: inv.lines?.data?.[0]?.description ?? 'Abo', amount: inv.amount_paid }];
	return lines.map((l) => ({ key: l.id, text: l.description ?? 'Abo', amount: l.amount }));
}

function updateSubscription(sub: any) {
	const end = iso(sub.cancel_at ?? sub.items?.data?.[0]?.current_period_end);
	const stopping = sub.cancel_at_period_end || !!sub.cancel_at;
	const status = stopping ? 'cancelling' : sub.status === 'past_due' || sub.status === 'unpaid' ? 'past_due' : sub.status === 'active' || sub.status === 'trialing' ? 'active' : null;
	if (!status) return;
	// A service the member cancelled on its own keeps its end date; its item is already gone at Stripe.
	run("UPDATE entitlements SET status = ?, period_end = COALESCE(?, period_end) WHERE stripe_subscription_id = ? AND status <> 'ended' AND stripe_item_id IS NOT NULL", status, end, sub.id);
}

function payOrder(order: Order, e: StripeEvent, extra: Extra, after: (() => Promise<unknown>)[]) {
	const o = e.data.object;
	const lines = JSON.parse(order.lines) as Line[];
	const cart = JSON.parse(order.cart) as Cart;
	const member = memberById(order.member_id)!;
	const customer = idOf(o.customer);
	const ship = o.collected_information?.shipping_details ?? o.shipping_details ?? null;
	run('UPDATE orders SET paid_at = ?, stripe_session_id = COALESCE(stripe_session_id, ?), stripe_payment_intent = ?, ship_to = ? WHERE id = ?',
		now(), o.id, idOf(o.payment_intent), ship ? JSON.stringify({ name: ship.name, ...ship.address, phone: o.customer_details?.phone }) : null, order.id);
	if (customer) run('UPDATE members SET stripe_customer_id = ? WHERE id = ? AND NOT EXISTS (SELECT 1 FROM members WHERE stripe_customer_id = ?)', customer, member.id, customer);

	// Income by category, so the year-end report needs no manual split.
	const byCategory = new Map<string, number>();
	for (const l of lines) byCategory.set(l.category, (byCategory.get(l.category) ?? 0) + l.amount);
	for (const [category, amount] of byCategory)
		book({ date: eventDate(e), kind: 'income', category, description: `Bestellung ${order.id}`, amount, counterparty: member.email, source: 'stripe', ref: `order:${order.id}:${category}` });
	if (typeof o.amount_total === 'number' && o.amount_total !== order.total) log.error('Stripe charged a different total than the order', { order: order.id, order_total: order.total, stripe_total: o.amount_total });
	bookFee(e, `order:${order.id}`, order.total, extra.fee, order.id);

	const at = new Date(e.created * 1000).toISOString();
	const deferred = new Set(deferredYearly(lines).map((l) => l.sku));
	const subscription = idOf(o.subscription);
	const source = String(o.id).startsWith('cs_sandbox_') ? 'sandbox' : 'stripe';
	const later: string[] = [];
	for (const id of cart.plans as PlanId[]) {
		const isDeferred = deferred.has(id);
		const ent = startEntitlement({
			memberId: member.id, orderId: order.id, plan: id, source,
			subscription: isDeferred ? null : subscription,
			item: isDeferred ? null : (extra.items?.[id] ?? (subscription ? `pending:${id}` : null)),
			periodEnd: isDeferred ? nextPeriod(at, 'year') : (extra.periodEnd ?? nextPeriod(at, plan(id).interval))
		});
		if (isDeferred) later.push(ent);
	}
	if (later.length && customer) enqueue('stripe.renewals', { customer, subscription, entitlements: later }, { member: member.id, key: `renewals:${order.id}` });
	if (cart.existingDomain && addExternalDomain(member.id, cart.existingDomain) === 'exists') {
		const owner = get<{ member_id: string }>('SELECT member_id FROM domains WHERE name = ?', cart.existingDomain)?.member_id;
		if (owner !== member.id) enqueue('admin.note', { text: `${member.email} wants to use ${cart.existingDomain} (order ${order.id}), but another member has it here. Ask who owns it.` }, { member: member.id, key: `own-domain:${order.id}` });
	}
	for (const d of cart.domains) {
		run("INSERT INTO domains (id, name, member_id, order_id, kind, status, price, is_primary, created_at) VALUES (?,?,?,?,'registered','pending',?, NOT EXISTS (SELECT 1 FROM domains WHERE member_id = ? AND is_primary = 1), ?) ON CONFLICT (name) DO NOTHING",
			`dom_${order.id}_${d}`, d, member.id, order.id, lines.find((l) => l.sku === `domain-${d}`)!.amount, member.id, now());
		enqueue('domain.register', { domain: d, order: order.id }, { member: member.id, key: `register:${order.id}:${d}` });
	}
	for (const d of cart.renewals) enqueue('domain.renew', { domain: d, order: order.id }, { member: member.id, key: `renew:${order.id}:${d}` });
	if (cart.topup) run('INSERT INTO llm_topups (member_id, month, amount, order_id, created_at) VALUES (?,?,?,?,?) ON CONFLICT (order_id) DO NOTHING', member.id, currentMonth(), cart.topup, order.id, now());

	setOrderStatus(order.id, order.kind === 'kit' ? 'paid' : order.kind === 'mail-in' ? 'awaiting_parcel' : 'completed');
	if (order.kind === 'kit') enqueue('calendar.book', { order: order.id }, { member: member.id, key: `calendar:${order.id}` });
	const link = `${config().siteUrl}/orders/${order.id}${order.kind === 'mail-in' ? '/rma' : ''}?key=${order.access_key}`;
	after.push(() => send({ to: member.email, ...mails.paid(order.id, order.kind, chf(order.total))(order.lang), link }));
}
