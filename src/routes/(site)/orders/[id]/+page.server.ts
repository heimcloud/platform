import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Line } from '#lib/cart.ts';
import { FLOW, orderEvents, visibleOrder } from '#lib/server/checkout.ts';
import { clearCart } from '#lib/server/http.ts';

export const load: PageServerLoad = ({ params, url, locals, cookies }) => {
	const key = url.searchParams.get('key');
	const o = visibleOrder(params.id, key, locals.member);
	if (!o) error(404, 'Order not found');
	const returning = url.searchParams.has('paid');
	if (returning && o.status !== 'pending') clearCart(cookies);
	return {
		returning, query: key ? `?key=${key}` : '',
		order: { id: o.id, kind: o.kind, status: o.status, total: o.total, refunded: o.refunded, tracking: o.tracking, created: o.created_at, lines: JSON.parse(o.lines) as Line[] },
		flow: FLOW[o.kind], events: orderEvents(o.id).map((e) => ({ status: e.status, at: e.created_at }))
	};
};
