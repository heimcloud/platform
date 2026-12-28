import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseCart } from '#lib/cart.ts';
import { readCart, text, writeCart } from '#lib/server/http.ts';
import { plansFrom } from '#lib/server/plans.ts';

export const load: PageServerLoad = ({ cookies }) => ({ cart: readCart(cookies) });
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		const cart = readCart(cookies);
		writeCart(cookies, parseCart({ ...cart, hardware: { base: text(f, 'base'), storage: text(f, 'storage'), mount: text(f, 'mount') }, plans: plansFrom(f) }));
		redirect(303, '/checkout');
	}
};
