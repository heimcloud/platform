import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isDev } from '#lib/server/config.ts';
import { createTestBundle } from '#lib/server/dev.ts';
import { inbox } from '#lib/server/mail.ts';
import { providerLog } from '#lib/server/providers/log.ts';

const only = () => {
	if (!isDev()) error(404, 'Only in the sandbox');
};
export const load: PageServerLoad = () => {
	only();
	return {
		inbox: inbox(40) as { id: number; recipient: string; subject: string; body: string; link: string | null; status: string; created_at: string }[],
		log: providerLog(60) as { id: number; provider: string; action: string; request: string; response: string; created_at: string }[]
	};
};
export const actions: Actions = {
	bundle: async () => {
		only();
		redirect(303, `/admin/members/${(await createTestBundle()).memberId}`);
	}
};
