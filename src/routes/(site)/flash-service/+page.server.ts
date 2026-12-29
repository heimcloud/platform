import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { readCart, text, writeCart } from '#lib/server/http.ts';

export const load: PageServerLoad = ({ cookies }) => {
	const flash = readCart(cookies).flash;
	return { device: flash?.device ?? '', restore: flash?.restore ?? false };
};
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		const restore = f.get('restore') === '1';
		writeCart(cookies, { ...readCart(cookies), flash: { device: text(f, 'device', 120), ...(restore ? { restore: true } : {}) } });
		redirect(303, '/checkout');
	}
};
