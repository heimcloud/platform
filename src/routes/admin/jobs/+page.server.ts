import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { text } from '#lib/server/http.ts';
import { closeJob, jobById, listJobs, retryJob, runJobs } from '#lib/server/jobs.ts';
import { completeJob } from '#lib/server/provision.ts';

export const load: PageServerLoad = () => ({ open: listJobs(['action', 'failed']), queued: listJobs(['queued', 'running'], 50), done: listJobs(['done'], 30) });
export const actions: Actions = {
	retry: async ({ request }) => {
		await retryJob(Number(text(await request.formData(), 'id')));
	},
	complete: async ({ request }) => {
		const f = await request.formData();
		const id = Number(text(f, 'id'));
		const problem = completeJob(id, Object.fromEntries([...f].map(([k, v]) => [k, String(v).slice(0, 4000)])));
		if (problem) return fail(400, { id, problem });
		await runJobs();
	},
	dismiss: async ({ request }) => {
		const id = Number(text(await request.formData(), 'id'));
		// Only a job that has finished trying: a provisioning step has to be done or retried.
		if (jobById(id)?.status === 'failed') closeJob(id, 'Dismissed by an admin.');
	}
};
