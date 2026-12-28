import type { PageServerLoad } from './$types';
import { config } from '#lib/server/config.ts';
import { yearReport } from '#lib/server/ledger.ts';
import { today } from '#lib/server/time.ts';

export const load: PageServerLoad = ({ url }) => {
	const y = url.searchParams.get('year') ?? '';
	return { r: yearReport(/^\d{4}$/.test(y) ? y : today().slice(0, 4)), today: today(), verein: { name: config().verein.name, address: config().verein.address } };
};
