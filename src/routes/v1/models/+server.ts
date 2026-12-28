import type { RequestHandler } from './$types';
import { authenticate, models } from '#lib/server/llm.ts';

export const GET: RequestHandler = ({ request }) => {
	const auth = authenticate(request);
	return auth instanceof Response ? auth : Response.json(models());
};
