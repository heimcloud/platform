import type { RequestHandler } from './$types';
import { chat } from '#lib/server/llm.ts';

export const POST: RequestHandler = ({ request }) => chat(request);
