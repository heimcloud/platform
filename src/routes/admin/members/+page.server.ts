import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { all } from '#lib/server/db.ts';
import { text } from '#lib/server/http.ts';
import { ensureMember, validEmail } from '#lib/server/members.ts';

export const load: PageServerLoad = ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').slice(0, 100);
	const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
	return {
		q,
		members: all<{ id: string; email: string; name: string; slug: string; created_at: string; services: string | null; machines: number }>(
			`SELECT m.id, m.email, m.name, m.slug, m.created_at,
			   (SELECT group_concat(service, ', ') FROM entitlements WHERE member_id = m.id AND status <> 'ended') AS services,
			   (SELECT COUNT(*) FROM machines WHERE member_id = m.id AND revoked_at IS NULL) AS machines
			 FROM members m WHERE m.email LIKE ? ESCAPE '\\' OR m.name LIKE ? ESCAPE '\\' OR m.slug LIKE ? ESCAPE '\\' ORDER BY m.created_at DESC LIMIT 300`, like, like, like)
	};
};
export const actions: Actions = {
	create: async ({ request }) => {
		const f = await request.formData();
		const email = validEmail(text(f, 'email'));
		if (!email) return fail(400, { problem: 'This email address is not valid.' });
		redirect(303, `/admin/members/${ensureMember(email, text(f, 'name', 120)).id}`);
	}
};
