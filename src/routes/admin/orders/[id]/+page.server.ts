import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { Line } from '#lib/cart.ts';
import { createPairing } from '#lib/server/agent.ts';
import { FLOW, orderById, orderEvents, shipTo } from '#lib/server/checkout.ts';
import { config } from '#lib/server/config.ts';
import { all } from '#lib/server/db.ts';
import { advance } from '#lib/server/fulfil.ts';
import { text } from '#lib/server/http.ts';
import { memberById } from '#lib/server/members.ts';

export const load: PageServerLoad = ({ params }) => {
	const o = orderById(params.id);
	if (!o) error(404, 'Order not found');
	const m = memberById(o.member_id)!;
	const { secretKey } = config().stripe;
	return {
		order: { id: o.id, kind: o.kind, status: o.status, total: o.total, refunded: o.refunded, tracking: o.tracking, created: o.created_at, paid: o.paid_at, lines: JSON.parse(o.lines) as Line[], device: JSON.parse(o.cart).flash?.device as string | undefined },
		shipTo: shipTo(o), phone: o.ship_to ? (JSON.parse(o.ship_to).phone as string | undefined) : undefined, member: { id: m.id, name: m.name, email: m.email }, flow: FLOW[o.kind], events: orderEvents(o.id),
		slip: `/orders/${o.id}/rma?key=${o.access_key}`, stripe: o.stripe_payment_intent ? `https://dashboard.stripe.com/${secretKey.includes('_test_') ? 'test/' : ''}payments/${o.stripe_payment_intent}` : null,
		bookings: all<{ uid: string; title: string; starts_at: string; ends_at: string }>('SELECT uid, title, starts_at, ends_at FROM calendar_events WHERE order_id = ? ORDER BY starts_at', o.id)
	};
};
export const actions: Actions = {
	move: async ({ params, request }) => {
		const f = await request.formData();
		const problem = await advance(params.id, text(f, 'status'), text(f, 'tracking', 60));
		if (problem) return fail(400, { problem });
	},
	pair: async ({ params }) => {
		const o = orderById(params.id)!;
		return { token: createPairing(o.member_id, o.kind === 'kit' ? 'Heimcloud Box' : 'Neo') };
	}
};
