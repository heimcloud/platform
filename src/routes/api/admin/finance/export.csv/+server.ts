import type { RequestHandler } from './$types';
import { exportCsv } from '#lib/server/ledger.ts';
import { today } from '#lib/server/time.ts';

export const GET: RequestHandler = ({ url }) => {
	const year = url.searchParams.get('year') ?? today().slice(0, 4);
	if (!/^\d{4}$/.test(year)) return Response.json({ error: 'year must have four digits' }, { status: 400 });
	return new Response(exportCsv(year), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="heimcloud-buchhaltung-${year}.csv"` } });
};
