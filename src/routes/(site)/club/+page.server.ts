import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseCart } from '#lib/cart.ts';
import { readCart, writeCart } from '#lib/server/http.ts';
import { plansFrom } from '#lib/server/plans.ts';

export const load: PageServerLoad = ({ cookies }) => ({ cart: readCart(cookies) });
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		writeCart(cookies, parseCart({ ...readCart(cookies), plans: plansFrom(f), domains: f.getAll('domain').map(String) }));
		redirect(303, '/checkout');
	}
};
