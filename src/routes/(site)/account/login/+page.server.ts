import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allow, client, text } from '#lib/server/http.ts';
import { requestLogin, validEmail } from '#lib/server/members.ts';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.member) redirect(303, '/account');
};
export const actions: Actions = {
	default: async (event) => {
		const typed = text(await event.request.formData(), 'email');
		const email = validEmail(typed);
		if (!email) return fail(400, { problem: 'bad' as const, email: typed });
		if (!allow(`login:${email}`, 4, 900) || !allow(`login:${client(event)}`, 40, 900)) return fail(429, { problem: 'many' as const, email: typed });
		const { sent, link } = await requestLogin(email, event.locals.lang);
		return sent ? { sent: true, link, email } : fail(503, { problem: 'failed' as const, email: typed });
	}
};
