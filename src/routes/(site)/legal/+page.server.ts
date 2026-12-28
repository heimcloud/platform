import type { PageServerLoad } from './$types';
import { config } from '#lib/server/config.ts';

export const load: PageServerLoad = () => {
	const { name, address, email } = config().verein;
	return { verein: { name, address, email } };
};
