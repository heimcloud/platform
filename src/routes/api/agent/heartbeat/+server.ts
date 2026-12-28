import type { RequestHandler } from './$types';
import { bearer, buildManifest, heartbeat, machineByToken } from '#lib/server/agent.ts';

export const POST: RequestHandler = async ({ request }) => {
	const machine = machineByToken(bearer(request));
	if (!machine) return Response.json({ error: 'This server is not enrolled.' }, { status: 401 });
	const body = await request.json().catch(() => null);
	if (!body || typeof body !== 'object') return Response.json({ error: 'Send a JSON object.' }, { status: 400 });
	heartbeat(machine, body);
	return Response.json({ ok: true, config_hash: buildManifest(machine).config_hash });
};
