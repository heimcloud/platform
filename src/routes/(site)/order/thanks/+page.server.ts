import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { get } from '#lib/server/db.ts';

/** Stable address for links from Stripe: the session id leads to the order page. */
export const load: PageServerLoad = ({ url }) => {
	const session = url.searchParams.get('session_id') ?? '';
	const o = session && get<{ id: string; access_key: string }>('SELECT id, access_key FROM orders WHERE stripe_session_id = ?', session);
	redirect(303, o ? `/orders/${o.id}?key=${o.access_key}&paid=1` : '/account');
};
