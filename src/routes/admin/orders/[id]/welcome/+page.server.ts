import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { withoutDrive } from '#lib/cart.ts';
import { orderById, orderLines } from '#lib/server/checkout.ts';
import { memberById } from '#lib/server/members.ts';
import { activeDomains } from '#lib/server/provision.ts';

export const load: PageServerLoad = ({ params }) => {
	const o = orderById(params.id);
	if (!o || o.kind === 'digital') error(404, 'No welcome sheet for this order');
	const domains = activeDomains(o.member_id);
	return { domain: (domains.find((d) => d.is_primary) ?? domains[0])?.name, id: o.id, to: o.lang, name: memberById(o.member_id)!.name, hardwareOnly: withoutDrive(orderLines(o)) };
};
