import type { LayoutServerLoad } from './$types';
import { priceCart } from '#lib/cart.ts';
import { config } from '#lib/server/config.ts';
import { readCart } from '#lib/server/http.ts';

export const load: LayoutServerLoad = ({ locals, cookies }) => ({
	lang: locals.lang,
	mode: config().mode,
	siteUrl: config().siteUrl,
	signedIn: !!locals.member,
	contact: config().verein.email,
	cartCount: priceCart(readCart(cookies)).lines.length
});
