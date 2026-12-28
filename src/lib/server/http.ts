import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { emptyCart, parseCart, type Cart } from '#lib/cart.ts';
import { config } from './config.ts';

const hits = new Map<string, { n: number; until: number }>();
/** Counts one attempt. Returns false when `max` in `seconds` is exceeded. */
export function allow(key: string, max: number, seconds: number): boolean {
	const t = Date.now();
	if (hits.size > 5000) for (const [k, h] of hits) if (h.until < t) hits.delete(k);
	const h = hits.get(key);
	if (!h || h.until < t) {
		hits.set(key, { n: 1, until: t + seconds * 1000 });
		return true;
	}
	return ++h.n <= max;
}
/**
 * The visitor's address as SWAG reports it. SWAG appends the address it saw, so
 * only the end of the list can be trusted. On a custom domain SWAG passes the
 * request to itself once more and appends its own loopback address.
 */
export function client(event: RequestEvent): string {
	const seen = (event.request.headers.get('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
	if (seen.length > 1 && /^(127\.0\.0\.1|::1)$/.test(seen.at(-1)!)) seen.pop();
	if (seen.length) return seen.at(-1)!;
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}

const secure = () => config().siteUrl.startsWith('https://');
export const cookieOptions = (maxAge: number) => ({ path: '/', httpOnly: true, sameSite: 'lax' as const, secure: secure(), maxAge });

export function readCart(cookies: Cookies): Cart {
	try {
		return parseCart(JSON.parse(cookies.get('hc_cart') ?? 'null'));
	} catch {
		return emptyCart();
	}
}
export const writeCart = (cookies: Cookies, cart: Cart) => cookies.set('hc_cart', JSON.stringify(parseCart(cart)), cookieOptions(14 * 86400));
export const clearCart = (cookies: Cookies) => cookies.delete('hc_cart', { path: '/' });

export const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? '').trim().slice(0, max);
