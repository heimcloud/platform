import type { RequestHandler } from './$types';
import { POPULAR_TLDS, domainPrice, normalizeDomain } from '#lib/catalog.ts';
import { allow, client } from '#lib/server/http.ts';
import { registrar } from '#lib/server/providers/index.ts';

export const GET: RequestHandler = async (event) => {
	if (!allow(`domains:${client(event)}`, 30, 60)) return Response.json({ error: 'Too many searches. Wait a minute.' }, { status: 429 });
	const query = (event.url.searchParams.get('query') ?? '').trim().slice(0, 80);
	const full = query.includes('.') ? normalizeDomain(query) : null;
	const name = full ? full.split('.')[0] : normalizeDomain(`${query}.ch`)?.split('.')[0];
	if (!name || (query.includes('.') && !full)) return Response.json({ error: 'Enter a name such as "myfamily" or a domain such as "myfamily.ch".' }, { status: 400 });
	const domains = [...new Set([...(full ? [full] : []), ...POPULAR_TLDS.map((t) => `${name}.${t}`)])];
	const r = registrar();
	const results = (await r.check(domains)).map((a) => ({ domain: a.domain, status: a.status, price: domainPrice(a.domain), currency: 'CHF', interval: 'year' }));
	return Response.json({ query: full ?? name, mock: r.mode === 'mock', results }, { headers: { 'cache-control': 'no-store' } });
};
