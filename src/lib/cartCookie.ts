import { emptyCart, parseCart, type Cart } from '#lib/cart.ts';

export const CART_COOKIE = 'hc_cart';
export const CART_SECONDS = 14 * 86400;

function current(): Cart {
	try {
		const raw = document.cookie.split('; ').find((c) => c.startsWith(`${CART_COOKIE}=`))?.slice(CART_COOKIE.length + 1);
		return raw ? parseCart(JSON.parse(decodeURIComponent(raw))) : emptyCart();
	} catch {
		return emptyCart();
	}
}
/**
 * Browser only. Replaces parts of the cart and keeps the rest, so /hardware never
 * loses the services and /club never loses the box. It is done at once, so a link
 * clicked right after a choice already finds the new cart. Returns true on a change.
 */
export function patchCart(part: Partial<Cart>): boolean {
	const before = current();
	const next = JSON.stringify(parseCart({ ...before, ...part }));
	if (next === JSON.stringify(before)) return false;
	document.cookie = `${CART_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=${CART_SECONDS}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
	return true;
}
