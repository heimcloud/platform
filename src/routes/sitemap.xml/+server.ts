import type { RequestHandler } from './$types';
import { config } from '#lib/server/config.ts';

const ROUTES: { path: string; changefreq: string; priority: string }[] = [
	{ path: '/', changefreq: 'weekly', priority: '1.0' },
	{ path: '/hardware', changefreq: 'weekly', priority: '0.9' },
	{ path: '/club', changefreq: 'weekly', priority: '0.9' },
	{ path: '/apps', changefreq: 'weekly', priority: '0.9' },
	{ path: '/flash-service', changefreq: 'monthly', priority: '0.8' },
	{ path: '/credits', changefreq: 'monthly', priority: '0.5' },
	{ path: '/legal', changefreq: 'yearly', priority: '0.3' }
];

export const GET: RequestHandler = () => {
	const { mode, siteUrl } = config();
	const urls =
		mode === 'dev'
			? ''
			: ROUTES.map(
					(r) =>
						`  <url>\n    <loc>${siteUrl}${r.path}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
				).join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
