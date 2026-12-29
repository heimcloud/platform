import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import type { Lang } from '#lib/catalog.ts';
import { config } from '#lib/server/config.ts';
import { adminHeader, same } from '#lib/server/crypto.ts';
import { logger, seenUser } from '#lib/server/log.ts';
import { sessionMember } from '#lib/server/members.ts';
import { start } from '#lib/server/schedule.ts';

const log = logger('http');
export const init = () => start();

/** Called by programs with their own token or signature, never by a browser form. */
const MACHINE = /^\/(api\/stripe\/webhook|api\/agent|v1)(\/|$)/;
const ADMIN = /^\/(admin|api\/admin)(\/|$)/;
const deny = (status: number, message: string) => new Response(message, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

function language(cookie: string | undefined, accept: string | null): Lang {
	if (cookie === 'de' || cookie === 'en') return cookie;
	// German is the default; English only for a browser that prefers it and lists no German.
	return accept && /^en/i.test(accept) && !/\bde\b/i.test(accept) ? 'en' : 'de';
}

export const handle: Handle = async ({ event, resolve }) => {
	const { request, url, cookies, locals } = event;
	// The matched route, not the typed address: "/%61dmin" is the admin area too.
	const path = event.route.id?.replace(/\/\([^)]+\)/g, '') || url.pathname;
	const c = config();

	if (!MACHINE.test(path) && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
		const origin = request.headers.get('origin');
		if (!origin || !c.trustedOrigins.includes(origin)) return deny(403, 'This request did not come from the Heimcloud site.');
	}
	// SWAG adds this header only behind the login. A request that reached the app
	// another way has no valid one, so the admin area stays closed.
	if (ADMIN.test(path) && c.adminAuth && !same(request.headers.get('x-platform-admin') ?? '', adminHeader())) return deny(403, 'The admin area is only open behind the login page.');

	locals.lang = language(cookies.get('hc_lang'), request.headers.get('accept-language'));
	locals.member = MACHINE.test(path) ? null : sessionMember(cookies.get('hc_session'));
	if (locals.member) seenUser(locals.member.id);

	const response = await resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', locals.lang === 'de' ? 'de-CH' : 'en') });
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('referrer-policy', 'same-origin');
	if (c.mode === 'dev' || ADMIN.test(path) || /^\/(account|orders|order|checkout|login)/.test(path)) response.headers.set('x-robots-tag', 'noindex, nofollow');
	if (locals.member || ADMIN.test(path) || path.startsWith('/orders')) response.headers.set('cache-control', 'private, no-store');
	return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind === 'unknown') log.error('request failed', { path: event.url.pathname, err: error });
};
