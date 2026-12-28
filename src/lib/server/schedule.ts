import { Gauge } from 'prom-client';
import { config } from './config.ts';
import { all, db, run, saveSetting, setting } from './db.ts';
import { openJobs, recoverJobs, runJobs } from './jobs.ts';
import { bookLlmCosts } from './llm.ts';
import { job, logger, setupLogging, startMetrics, buildInfo } from './log.ts';
import { mails, send } from './mail.ts';
import { memberById, type Entitlement } from './members.ts';
import { endEntitlement, type Domain } from './provision.ts';
import { addDays, nextPeriod, now, today } from './time.ts';

const log = logger('schedule');

/** Ends what has run out, reminds about domains and books daily costs. Safe to run at any time. */
export async function sweep() {
	const t = now();
	const after: (() => Promise<unknown>)[] = [];
	// Stripe ends its own subscriptions; these are the ones it no longer tracks.
	for (const e of all<Entitlement>("SELECT * FROM entitlements WHERE status = 'cancelling' AND period_end < ? AND stripe_item_id IS NULL", t)) endEntitlement(e.id, after);
	for (const e of all<Entitlement>("SELECT * FROM entitlements WHERE status = 'active' AND period_end < ? AND source <> 'stripe'", t)) {
		let end = e.period_end!;
		while (end < t) end = nextPeriod(end, e.interval);
		run('UPDATE entitlements SET period_end = ? WHERE id = ?', end, e.id);
	}
	for (const d of all<Domain>("SELECT * FROM domains WHERE kind = 'registered' AND status = 'active' AND expires_at < ? AND (reminded_for IS NULL OR reminded_for <> expires_at)", addDays(t, 30))) {
		const m = memberById(d.member_id)!;
		run('UPDATE domains SET reminded_for = expires_at WHERE id = ?', d.id);
		after.push(() => send({ to: m.email, ...mails.domainRenewal(d.name, d.expires_at!.slice(0, 10))(m.lang), link: `${config().siteUrl}/account#domains` }));
	}
	run("UPDATE domains SET status = 'expired' WHERE kind = 'registered' AND status = 'active' AND expires_at < ?", t);
	run('DELETE FROM sessions WHERE expires_at < ?', t);
	// Unpaid orders hold a name and an address: do not keep them.
	run("DELETE FROM orders WHERE status = 'pending' AND created_at < ?", addDays(t, -7));
	if (setting('llm_booked', '') !== today()) {
		bookLlmCosts();
		saveSetting('llm_booked', today());
	}
	for (const f of after) await f().catch((err) => log.error('mail after sweep failed', { err }));
}

let started = false;
export function start() {
	if (started) return;
	started = true;
	setupLogging();
	startMetrics();
	buildInfo(process.env.PLATFORM_VERSION);
	new Gauge({ name: 'heimcloud_jobs_waiting', help: 'Jobs that wait for a person or have failed.', collect() { this.set(openJobs()); } });
	const c = config();
	db();
	recoverJobs();
	if (c.stripe.refusedLiveKey) log.error('a live Stripe key is set in the sandbox and is ignored');
	log.info('platform started', { event: 'start', mode: c.mode, site: c.siteUrl });
	const tick = () => void runJobs().catch((err) => log.error('job runner failed', { err }));
	const hourly = () => void job('hourly_care', sweep).catch(() => {});
	tick();
	hourly();
	setInterval(tick, 20000).unref();
	setInterval(hourly, 3600e3).unref();
}
