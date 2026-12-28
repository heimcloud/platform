import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { config, isDev } from '#lib/server/config.ts';
import { saveSetting } from '#lib/server/db.ts';
import { text } from '#lib/server/http.ts';
import { events } from '#lib/server/providers/calendar.ts';
import { calendar } from '#lib/server/providers/index.ts';
import { hours, type Hours } from '#lib/server/workbench.ts';

export const load: PageServerLoad = () => ({
	hours: hours(), events: events() as { uid: string; order_id: string | null; title: string; starts_at: string; ends_at: string; provider: string }[],
	rustical: { url: config().rustical.url, jobs: config().rustical.jobsCalendar, live: !isDev() && !!config().rustical.url }
});
export const actions: Actions = {
	hours: async ({ request }) => {
		const f = await request.formData();
		const h: Hours = {};
		for (let d = 0; d < 7; d++) {
			const from = text(f, `from_${d}`, 5), to = text(f, `to_${d}`, 5);
			if (!from && !to) h[d] = null;
			else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(from) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(to) || from >= to) return fail(400, { problem: 'Each open day needs a start before its end. Leave both empty for a closed day.' });
			else h[d] = { from, to };
		}
		saveSetting('workbench_hours', h);
		return { ok: 'Workbench hours saved. New bookings use them.' };
	},
	test: async () => {
		try {
			return { ok: await calendar().test() };
		} catch (e) {
			return fail(502, { problem: `RustiCal did not answer as expected: ${(e as Error).message}` });
		}
	}
};
