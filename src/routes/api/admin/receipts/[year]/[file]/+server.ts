import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RequestHandler } from './$types';
import { config } from '#lib/server/config.ts';

const TYPES: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
export const GET: RequestHandler = async ({ params }) => {
	const ext = /^[\w-]+\.(pdf|png|jpg|webp)$/.exec(params.file)?.[1];
	if (!ext || !/^\d{4}$/.test(params.year)) return new Response('Not found', { status: 404 });
	try {
		const data = await readFile(join(config().dataDir, 'receipts', params.year, params.file));
		return new Response(new Uint8Array(data), { headers: { 'content-type': TYPES[ext], 'content-disposition': `inline; filename="${params.file}"` } });
	} catch {
		return new Response('Not found', { status: 404 });
	}
};
