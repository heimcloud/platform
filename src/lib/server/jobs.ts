import { all, get, run } from './db.ts';
import { job as countJob, logger } from './log.ts';
import { NeedsAdmin } from './providers/types.ts';
import { now } from './time.ts';

const log = logger('jobs');
export interface Job { id: number; kind: string; dedupe: string; member_id: string | null; payload: string; status: 'queued' | 'running' | 'done' | 'action' | 'failed'; attempts: number; run_after: string; message: string | null; created_at: string; updated_at: string }
type Handler = (payload: any, job: Job) => Promise<string | void>;
export const handlers: Record<string, Handler> = {};
const MAX_ATTEMPTS = 6;

/** Adds a job once per key. With `again`, a finished job of the same key runs again. */
export function enqueue(kind: string, payload: object, o: { key: string; member?: string; again?: boolean; after?: string }) {
	const t = now();
	run(
		`INSERT INTO jobs (kind, dedupe, member_id, payload, status, run_after, created_at, updated_at) VALUES (?,?,?,?,'queued',?,?,?)
		 ON CONFLICT (dedupe) DO ${o.again ? "UPDATE SET status = 'queued', attempts = 0, payload = excluded.payload, run_after = excluded.run_after, message = NULL, updated_at = excluded.updated_at" : 'NOTHING'}`,
		kind, `${kind}|${o.key}`, o.member, JSON.stringify(payload), o.after ?? t, t, t
	);
}

let running: Promise<void> | null = null;
let more = false;
/** Works through due jobs, one at a time. Calls during a run are picked up by it. */
export function runJobs(): Promise<void> {
	more = true;
	return (running ??= (async () => {
		// Without a pause an empty run would end before `running` is assigned, and
		// the finished promise would then block every later run.
		await Promise.resolve();
		try {
			while (more) {
				more = false;
				for (;;) {
					const j = get<Job>("SELECT * FROM jobs WHERE status = 'queued' AND run_after <= ? ORDER BY run_after, id LIMIT 1", now());
					if (!j) break;
					await runOne(j);
				}
			}
		} finally {
			running = null;
		}
	})());
}
async function runOne(j: Job) {
	run("UPDATE jobs SET status = 'running', attempts = attempts + 1, updated_at = ? WHERE id = ?", now(), j.id);
	// Only a job that is still "running" is closed: it may have been queued again meanwhile.
	const close = (status: string, message: string | null, after = j.run_after) =>
		run("UPDATE jobs SET status = ?, message = ?, run_after = ?, updated_at = ? WHERE id = ? AND status = 'running'", status, message, after, now(), j.id);
	const h = handlers[j.kind];
	if (!h) return void close('failed', `No handler for "${j.kind}"`);
	try {
		let needs: NeedsAdmin | null = null;
		const done = await countJob(j.kind, async () => {
			try {
				return await h(JSON.parse(j.payload), j);
			} catch (e) {
				if (!(e instanceof NeedsAdmin)) throw e;
				needs = e;
			}
		});
		if (needs) {
			log.info('job waits for an admin', { event: 'job_action', job: j.kind, id: j.id });
			close('action', (needs as NeedsAdmin).message);
		} else close('done', done ?? null);
	} catch (e) {
		const n = j.attempts + 1;
		if (n >= MAX_ATTEMPTS) close('failed', (e as Error).message);
		else close('queued', (e as Error).message, new Date(Date.now() + 30000 * 4 ** (n - 1)).toISOString());
	}
}
/** A restart in the middle of a job leaves it "running": put it back in the queue. */
export const recoverJobs = () => run("UPDATE jobs SET status = 'queued' WHERE status = 'running'");
export const jobById = (id: number) => get<Job>('SELECT * FROM jobs WHERE id = ?', id);
export const listJobs = (statuses: string[], limit = 200) =>
	all<Job & { email: string | null }>(`SELECT j.*, m.email FROM jobs j LEFT JOIN members m ON m.id = j.member_id WHERE j.status IN (${statuses.map(() => '?').join(',')}) ORDER BY j.updated_at DESC LIMIT ?`, ...statuses, limit);
export const openJobs = () => get<{ n: number }>("SELECT COUNT(*) AS n FROM jobs WHERE status IN ('action','failed')")!.n;
export function retryJob(id: number) {
	run("UPDATE jobs SET status = 'queued', attempts = 0, run_after = ?, message = NULL, updated_at = ? WHERE id = ? AND status IN ('action','failed')", now(), now(), id);
	return runJobs();
}
export const closeJob = (id: number, message: string) => run("UPDATE jobs SET status = 'done', message = ?, updated_at = ? WHERE id = ?", message, now(), id);
