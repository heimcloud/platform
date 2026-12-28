import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseCart } from '#lib/cart.ts';
import { openCart, readCart, text, writeCart } from '#lib/server/http.ts';
import { plansFrom } from '#lib/server/plans.ts';

export const load: PageServerLoad = ({ cookies }) => ({ cart: openCart(cookies) });
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		// The box stays in the cart. Only its own button takes it out.
		writeCart(cookies, parseCart({ ...readCart(cookies), plans: plansFrom(f), domains: f.getAll('domain').map(String), existingDomain: text(f, 'existing', 253) }));
		redirect(303, '/checkout');
	}
};
