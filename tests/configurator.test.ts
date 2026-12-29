import type { Cookies } from '@sveltejs/kit';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cartDomains, parseCart, priceCart, withoutDrive, type Cart } from '../src/lib/cart.ts';
import { patchCart } from '../src/lib/cartCookie.ts';
import { POPULAR_TLDS, domainPrice, normalizeOwnDomain } from '../src/lib/catalog.ts';
import { readCart } from '../src/lib/server/http.ts';
import { actions as checkout } from '../src/routes/(site)/checkout/+page.server.ts';
import { actions as club } from '../src/routes/(site)/club/+page.server.ts';
import { actions as hardware } from '../src/routes/(site)/hardware/+page.server.ts';
import { GET as check } from '../src/routes/api/domains/check/+server.ts';
import { fresh } from './setup.ts';

beforeEach(() => void fresh());
afterEach(() => void vi.unstubAllGlobals());

function jar() {
	const m = new Map<string, string>();
	return { get: (k: string) => m.get(k), set: (k: string, v: string) => void m.set(k, v), delete: (k: string) => void m.delete(k) } as unknown as Cookies;
}
/** Posts a form to an action and returns where it sends the browser. */
async function post(action: unknown, cookies: Cookies, fields: [string, string][]) {
	const body = new FormData();
	for (const [k, v] of fields) body.append(k, v);
	const request = new Request('https://dev.heimcloud.site/', { method: 'POST', body });
	return (action as (e: object) => Promise<unknown>)({ request, cookies }).then(() => null, (e: { location: string }) => e.location);
}

test('the box and the services stay together on the way through the pages', async () => {
	const c = jar();
	expect(await post(hardware.default, c, [['base', 'zimablade16'], ['storage', 'sata1'], ['storage2', 'hdd4'], ['restore', '1'], ['to', 'club']])).toBe('/club#domains');
	expect(await post(club.default, c, [['plan_streamproxy', 'streamproxy-year'], ['plan_llm', 'llm-month'], ['domain', 'meier.dev'], ['domain', 'meier.swiss'], ['existing', 'meinefamilie.ch']])).toBe('/checkout');
	const full = { hardware: { base: 'zimablade16', storage: 'sata1', storage2: 'hdd4', restore: true }, plans: ['streamproxy-year', 'llm-month'], domains: ['meier.dev', 'meier.swiss'], renewals: [], existingDomain: 'meinefamilie.ch' };
	expect(readCart(c)).toEqual(full);
	await post(checkout.remove, c, [['sku', 'hw-restore']]);
	expect(readCart(c).hardware).toEqual({ base: 'zimablade16', storage: 'sata1', storage2: 'hdd4' });
	// Back to the hardware: another box, the same services and domains.
	expect(await post(hardware.default, c, [['base', 'minipc'], ['storage', 'nvme2'], ['to', 'checkout']])).toBe('/checkout');
	expect(readCart(c)).toEqual({ ...full, hardware: { base: 'minipc', storage: 'nvme2' } });
	await post(checkout.remove, c, [['sku', 'hw-minipc']]);
	await post(checkout.remove, c, [['sku', 'existing-domain']]);
	expect(readCart(c)).toEqual({ plans: full.plans, domains: full.domains, renewals: [] });
});
test('a page changes only its own part of the cart cookie', () => {
	const doc = { cookie: '' };
	vi.stubGlobal('document', { get cookie() { return `hc_lang=de; ${doc.cookie}`; }, set cookie(v: string) { doc.cookie = v.split(';')[0]; } });
	vi.stubGlobal('location', { protocol: 'https:' });
	const now = (): Cart => parseCart(JSON.parse(decodeURIComponent(doc.cookie.split('=')[1])));
	expect(patchCart({ hardware: { base: 'zimablade8', storage: 'sata1' } })).toBe(true);
	expect(patchCart({ plans: ['vpn-year'], domains: ['meier.io'], existingDomain: 'meinefamilie.ch' })).toBe(true);
	expect(patchCart({ plans: ['vpn-year'] })).toBe(false);
	expect(now()).toEqual({ hardware: { base: 'zimablade8', storage: 'sata1' }, plans: ['vpn-year'], domains: ['meier.io'], renewals: [], existingDomain: 'meinefamilie.ch' });
	expect(patchCart({ hardware: undefined, existingDomain: undefined })).toBe(true);
	expect(now()).toEqual({ plans: ['vpn-year'], domains: ['meier.io'], renewals: [] });
});
test('a domain the buyer owns is free and never registered as well', () => {
	const cart = parseCart({ existingDomain: ' https://www.MeineFamilie.ch/start ', domains: ['meinefamilie.ch', 'meier.com'] });
	expect(cart).toMatchObject({ existingDomain: 'meinefamilie.ch', domains: ['meier.com'] });
	expect(priceCart(cart).total).toBe(1900);
	expect(cartDomains(cart)).toEqual(['meinefamilie.ch', 'meier.com']);
	expect(priceCart(parseCart({ existingDomain: 'meinefamilie.ch' })).lines).toEqual([]);
	expect(parseCart({ existingDomain: 'keine domain' })).not.toHaveProperty('existingDomain');
	expect(normalizeOwnDomain('home.muster.ch')).toBe('home.muster.ch');
	expect(normalizeOwnDomain('www.ch')).toBe('www.ch');
});
test('only a box with the buyer\'s own drive is marked as shipped without Neo', () => {
	const marked = (cart: object) => withoutDrive(priceCart(parseCart(cart)).lines);
	expect(marked({ hardware: { base: 'minipc', storage: 'own' }, plans: ['vpn-year'] })).toBe(true);
	expect(marked({ hardware: { base: 'minipc', storage: 'nvme1' } })).toBe(false);
	expect(marked({ flash: { device: 'NUC' }, plans: ['vpn-year'] })).toBe(false);
});
test('the domain search offers every ending with a yearly price, the typed one first', async () => {
	const url = new URL('https://dev.heimcloud.site/api/domains/check?query=meinefamilie.dev');
	const r = await check({ url, request: new Request(url), getClientAddress: () => '192.0.2.9' } as never);
	const { results } = (await r.json()) as { results: { domain: string; price: number; interval: string }[] };
	expect(results[0].domain).toBe('meinefamilie.dev');
	expect(results.map((x) => x.domain.split('.')[1]).sort()).toEqual([...POPULAR_TLDS].sort());
	expect(POPULAR_TLDS).toHaveLength(18);
	for (const x of results) expect(x).toMatchObject({ price: domainPrice(x.domain), interval: 'year' });
	expect(results.every((x) => x.price > 0)).toBe(true);
});
