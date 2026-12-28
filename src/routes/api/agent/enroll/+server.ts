import type { RequestHandler } from './$types';
import { enroll } from '#lib/server/agent.ts';
import { allow, client } from '#lib/server/http.ts';
import { runJobs } from '#lib/server/jobs.ts';

export const POST: RequestHandler = async (event) => {
	if (!allow(`enroll:${client(event)}`, 30, 600)) return Response.json({ error: 'Too many attempts. Wait ten minutes.' }, { status: 429 });
	const r = enroll(await event.request.json().catch(() => null));
	if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
	void runJobs();
	const { ok: _, ...body } = r;
	return Response.json(body, { status: 201, headers: { 'cache-control': 'no-store' } });
};
