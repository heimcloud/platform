import type { LayoutServerLoad } from './$types';
import { openJobs } from '#lib/server/jobs.ts';

export const load: LayoutServerLoad = () => ({ todo: openJobs() });
