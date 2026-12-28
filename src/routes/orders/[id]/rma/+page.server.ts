import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { shipTo, visibleOrder } from '#lib/server/checkout.ts';
import { config } from '#lib/server/config.ts';
import { memberById } from '#lib/server/members.ts';

export const load: PageServerLoad = ({ params, url, locals }) => {
	const key = url.searchParams.get('key');
	const o = visibleOrder(params.id, key, locals.member);
	if (!o || o.kind !== 'mail-in' || o.status === 'pending') error(404, 'No packing slip for this order');
	const { name, address } = config().verein;
	const m = memberById(o.member_id)!;
	return {
		back: `/orders/${o.id}${key ? `?key=${key}` : ''}`, id: o.id, created: o.paid_at ?? o.created_at, device: JSON.parse(o.cart).flash?.device ?? '',
		to: address ? [name, ...address.split('\n')] : [], from: shipTo(o).length ? shipTo(o) : [m.name, m.email]
	};
};
