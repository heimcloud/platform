import type { PageServerLoad } from './$types';
import { all, get } from '#lib/server/db.ts';
import { listJobs } from '#lib/server/jobs.ts';
import { subscriptions } from '#lib/server/ledger.ts';
import { failedMails } from '#lib/server/mail.ts';
import { providerStatus } from '#lib/server/providers/index.ts';

const OPEN = "('paid','parts_ordered','assembling','awaiting_parcel','received','flashing')";
const count = (sql: string, ...p: string[]) => get<{ n: number }>(sql, ...p)!.n;
export const load: PageServerLoad = () => {
	const { mrr, arr } = subscriptions();
	return {
		figures: {
			orders: count(`SELECT COUNT(*) AS n FROM orders WHERE status IN ${OPEN}`),
			members: count("SELECT COUNT(DISTINCT member_id) AS n FROM entitlements WHERE status <> 'ended'"),
			online: count('SELECT COUNT(*) AS n FROM machines WHERE revoked_at IS NULL AND last_heartbeat_at > ?', new Date(Date.now() - 15 * 60000).toISOString()),
			machines: count('SELECT COUNT(*) AS n FROM machines WHERE revoked_at IS NULL'),
			mrr, arr
		},
		orders: all<{ id: string; status: string; kind: string; total: number; paid_at: string; email: string }>(`SELECT o.id, o.status, o.kind, o.total, o.paid_at, m.email FROM orders o JOIN members m ON m.id = o.member_id WHERE o.status IN ${OPEN} ORDER BY o.paid_at LIMIT 8`),
		jobs: listJobs(['action', 'failed'], 6).map((j) => ({ id: j.id, kind: j.kind, message: j.message, email: j.email, status: j.status })),
		hooks: all<{ stripe_event_id: string; type: string; status: string; error: string | null; received_at: string }>('SELECT * FROM webhook_events ORDER BY received_at DESC LIMIT 10'),
		providers: providerStatus(), failedMails: failedMails()
	};
};
