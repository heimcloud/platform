import type { RequestHandler } from './$types';
import { bearer, buildManifest, machineByToken } from '#lib/server/agent.ts';

export const GET: RequestHandler = ({ request }) => {
	const machine = machineByToken(bearer(request));
	if (!machine) return Response.json({ error: 'This server is not enrolled.' }, { status: 401 });
	const manifest = buildManifest(machine);
	const headers = { etag: `"${manifest.config_hash}"`, 'cache-control': 'no-store' };
	if (request.headers.get('if-none-match') === headers.etag) return new Response(null, { status: 304, headers });
	return Response.json(manifest, { headers });
};
