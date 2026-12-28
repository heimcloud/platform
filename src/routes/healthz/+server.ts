import { config } from '#lib/server/config.ts';
import { get } from '#lib/server/db.ts';

export const GET = () => {
	try {
		get('SELECT 1 FROM settings LIMIT 1');
		return Response.json({ status: 'ok', mode: config().mode, version: process.env.PLATFORM_VERSION ?? 'dev' });
	} catch {
		return Response.json({ status: 'error', error: 'database' }, { status: 503 });
	}
};
