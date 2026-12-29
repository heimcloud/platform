import type { RequestHandler } from './$types';
import { config } from '#lib/server/config.ts';

export const GET: RequestHandler = () => {
	const { mode, siteUrl } = config();
	const body =
		mode === 'dev'
			? 'User-agent: *\nDisallow: /\n'
			: [
					'User-agent: *',
					'Allow: /',
					'Allow: /llms.txt',
					'Allow: /llms-full.txt',
					'Disallow: /admin',
					'Disallow: /api',
					'Disallow: /account',
					'Disallow: /checkout',
					'Disallow: /orders',
					'Disallow: /order',
					'Disallow: /v1',
					'',
					`Sitemap: ${siteUrl}/sitemap.xml`,
					`# AI summary: ${siteUrl}/llms.txt`
				].join('\n') + '\n';
	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
