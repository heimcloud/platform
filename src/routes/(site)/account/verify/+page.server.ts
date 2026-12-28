import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { cookieOptions, text } from '#lib/server/http.ts';
import { login } from '#lib/server/log.ts';
import { consumeLogin, sessionMember } from '#lib/server/members.ts';

// Opening the link only shows a button. Mail scanners open links too, and would
// otherwise use up the token before the member can.
export const actions: Actions = {
	default: async ({ request, cookies, locals }) => {
		const s = consumeLogin(text(await request.formData(), 'token'), locals.lang);
		if (!s) {
			login('email_link', false, undefined, 'expired or used');
			return fail(400, { expired: true });
		}
		login('email_link', true, sessionMember(s.session)?.id);
		cookies.set('hc_session', s.session, cookieOptions(s.maxAge));
		redirect(303, '/account');
	}
};
