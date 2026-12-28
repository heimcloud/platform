import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { readCart, text, writeCart } from '#lib/server/http.ts';

export const load: PageServerLoad = ({ cookies }) => ({ device: readCart(cookies).flash?.device ?? '' });
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		writeCart(cookies, { ...readCart(cookies), flash: { device: text(f, 'device', 120) } });
		redirect(303, '/checkout');
	}
};
