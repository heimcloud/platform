import { beforeEach, expect, test } from 'vitest';
import { handle } from '../src/hooks.server.ts';
import { loadConfig, setConfig } from '#lib/server/config.ts';
import { adminHeader } from '#lib/server/crypto.ts';
import { client } from '#lib/server/http.ts';
import { fresh } from './setup.ts';

const SITE = 'https://heimcloud.test';
beforeEach(() => {
	fresh();
	setConfig(loadConfig({ PLATFORM_MODE: 'prod', PLATFORM_DB_PATH: ':memory:', SITE_URL: SITE, TRUSTED_ORIGINS: 'https://www.heimcloud.test', SESSION_SECRET: 'x'.repeat(40) }));
});
async function call(route: string, path: string, init: RequestInit = {}) {
	const event = { request: new Request(SITE + path, init), url: new URL(SITE + path), route: { id: route }, cookies: { get: () => undefined }, locals: {} };
	return (await handle({ event: event as any, resolve: async () => new Response('open') })).status;
}

test('the admin area needs the header that only the login page adds', async () => {
	for (const path of ['/admin', '/%61dmin', '/admin/__data.json']) {
		expect(await call('/admin', path)).toBe(403);
		expect(await call('/admin', path, { headers: { 'x-platform-admin': 'guess' } })).toBe(403);
		expect(await call('/admin', path, { headers: { 'x-platform-admin': adminHeader() } })).toBe(200);
	}
	expect(await call('/api/admin/finance/export.csv', '/api/%61dmin/finance/export.csv')).toBe(403);
	expect(await call('/(site)/club', '/club')).toBe(200);
});
test('forms are accepted from our own addresses only', async () => {
	const post = (origin?: string): RequestInit => ({ method: 'POST', headers: origin ? { origin } : {} });
	expect(await call('/(site)/checkout', '/checkout', post())).toBe(403);
	expect(await call('/(site)/checkout', '/checkout', post('https://evil.example'))).toBe(403);
	expect(await call('/(site)/checkout', '/checkout', post(SITE))).toBe(200);
	expect(await call('/(site)/checkout', '/checkout', post('https://www.heimcloud.test'))).toBe(200);
	expect(await call('/api/stripe/webhook', '/api/stripe/webhook', post())).toBe(200);
	expect(await call('/(site)/checkout', '/v1/../checkout', post())).toBe(403);
});
test('the visitor address comes from the end of the list SWAG writes', () => {
	const from = (xff?: string) => client({ request: new Request(SITE, { headers: xff ? { 'x-forwarded-for': xff } : {} }), getClientAddress: () => '172.18.0.2' } as any);
	expect(from('203.0.113.7')).toBe('203.0.113.7');
	expect(from('1.2.3.4, 203.0.113.7')).toBe('203.0.113.7');
	// A custom domain adds one hop inside SWAG.
	expect(from('1.2.3.4, 203.0.113.7, 127.0.0.1')).toBe('203.0.113.7');
	expect(from()).toBe('172.18.0.2');
});
