import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseCart } from '#lib/cart.ts';
import { openCart, readCart, text, writeCart } from '#lib/server/http.ts';

export const load: PageServerLoad = ({ cookies }) => ({ cart: openCart(cookies) });
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		// Only the box changes here. Services and domains stay as they are.
		writeCart(cookies, parseCart({ ...readCart(cookies), hardware: { base: text(f, 'base'), storage: text(f, 'storage') } }));
		redirect(303, f.get('to') === 'checkout' ? '/checkout' : '/club#domains');
	}
};
