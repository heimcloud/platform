import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cookieOptions, text } from '#lib/server/http.ts';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const f = await request.formData();
	cookies.set('hc_lang', f.get('lang') === 'en' ? 'en' : 'de', { ...cookieOptions(365 * 86400), httpOnly: false });
	const to = text(f, 'to', 500);
	redirect(303, /^\/(?![/\\])/.test(to) ? to : '/');
};
