import { describe, expect, test } from 'vitest';
import { NEO_SERVICES } from '../src/lib/apps.ts';
import { appsSchema, clubSchema, flashServiceSchema, hardwareSchema, homeFaqSchema, orgSchema, safeJsonLd, websiteSchema } from '../src/lib/seo.ts';
import { GET as llmsFull } from '../src/routes/llms-full.txt/+server.ts';
import { GET as llms } from '../src/routes/llms.txt/+server.ts';
import { GET as robots } from '../src/routes/robots.txt/+server.ts';
import { GET as sitemap } from '../src/routes/sitemap.xml/+server.ts';
import { fresh } from './setup.ts';

describe('SEO and AIO endpoints', () => {
	test('dev mode disallows all crawlers in robots.txt and keeps sitemap empty', async () => {
		fresh({ PLATFORM_MODE: 'dev', SITE_URL: 'https://dev.heimcloud.site' });
		expect(await (await robots({} as never)).text()).toBe('User-agent: *\nDisallow: /\n');
		expect(await (await sitemap({} as never)).text()).not.toContain('<url>');
	});

	test('prod robots.txt and sitemap.xml expose public routes and hide private areas', async () => {
		fresh({ PLATFORM_MODE: 'prod', SITE_URL: 'https://heimcloud.site' });
		const r = await (await robots({} as never)).text();
		expect(r).toContain('Allow: /llms.txt');
		expect(r).toContain('Disallow: /admin');
		expect(r).toContain('Disallow: /account');
		expect(r).toContain('Sitemap: https://heimcloud.site/sitemap.xml');

		const s = await (await sitemap({} as never)).text();
		for (const p of ['/', '/hardware', '/flash-service', '/club', '/apps', '/credits', '/legal'])
			expect(s).toContain(`<loc>https://heimcloud.site${p}</loc>`);
		expect(s).not.toContain('/admin');
		expect(s).not.toContain('/checkout');
	});

	test('llms.txt and llms-full.txt stay in sync with the catalog and all 55 Neo services', async () => {
		fresh({ PLATFORM_MODE: 'prod', SITE_URL: 'https://heimcloud.site' });
		const short = await (await llms({} as never)).text();
		expect(short).toContain('# Heimcloud');
		expect(short).toContain('Vereinsmitgliederbeitrag');
		expect(short).toContain('Backup Store');
		expect(short).toContain('https://heimcloud.site/llms-full.txt');

		const full = await (await llmsFull({} as never)).text();
		expect(full).toContain('1 TB SATA SSD');
		expect(full).toContain('Hermes AI assistant');
		for (const s of NEO_SERVICES) expect(full).toContain(s.name);
	});

	test('JSON-LD schemas serialize safely and cover organization, FAQ, hardware, services and apps', () => {
		const url = 'https://heimcloud.site';
		expect(safeJsonLd({ x: '</script><!--' })).not.toContain('</script>');
		expect(orgSchema(url, 'verein@heimcloud.site')['@type']).toContain('NGO');
		expect(websiteSchema(url, 'de').potentialAction.target.urlTemplate).toBe('https://heimcloud.site/apps?q={search_term_string}');
		expect(homeFaqSchema('de').mainEntity.length).toBeGreaterThanOrEqual(6);
		expect(hardwareSchema(url, 'de').itemListElement).toHaveLength(3);
		expect(flashServiceSchema(url, 'en').offers).toHaveLength(2);
		expect(clubSchema(url, 'de').hasOfferCatalog.itemListElement.length).toBeGreaterThanOrEqual(10);
		expect(appsSchema(url, 'en').mainEntity.numberOfItems).toBe(NEO_SERVICES.length);
	});
});
