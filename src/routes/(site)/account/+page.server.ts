import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad, RequestEvent } from './$types';
import { createPairing, fingerprint, inspect, isOnline, revokeMachine, setPublicMachine } from '#lib/server/agent.ts';
import { ordersOf, stripe } from '#lib/server/checkout.ts';
import { config } from '#lib/server/config.ts';
import { all } from '#lib/server/db.ts';
import { allow, readCart, text, writeCart } from '#lib/server/http.ts';
import { runJobs } from '#lib/server/jobs.ts';
import { budgetOf } from '#lib/server/llm.ts';
import { feature } from '#lib/server/log.ts';
import { endSession, entitled, entitlements, type Member } from '#lib/server/members.ts';
import { addExternalDomain, backupOf, cancelService, dnsOf, domainsOf, machinesOf, mailboxOf, requestMailbox, setPrimaryDomain, slotOf, tunnelOf, vpnAccount } from '#lib/server/provision.ts';

export const load: PageServerLoad = ({ locals }) => {
	const m = locals.member;
	if (!m) redirect(303, '/account/login');
	const c = config();
	const has = (s: Parameters<typeof entitled>[1]) => !!entitled(m.id, s);
	const machines = machinesOf(m.id).map((x) => {
		const slot = slotOf(x.id);
		return {
			id: x.id, label: x.label, hostname: x.hostname, version: x.neo_version, online: isOnline(x), last: x.last_heartbeat_at, applied: x.applied_hash, error: x.last_error,
			isPublic: !!x.is_public, fingerprint: fingerprint(x.ssh_host_public_key), manifest: inspect(x),
			vpn: slot ? { device: slot.device, ip: slot.addresses, port: slot.forwarded_port } : null
		};
	});
	const budget = has('llm') ? budgetOf(m.id) : null;
	const tunnel = tunnelOf(m.id);
	const b = backupOf(m.id);
	const box = mailboxOf(m.id);
	return {
		member: { email: m.email, name: m.name }, machines,
		services: entitlements(m.id).map((e) => ({ id: e.id, service: e.service, plan: e.plan, price: e.price, interval: e.interval, status: e.status, end: e.period_end })),
		vpn: has('vpn') ? { ready: !!vpnAccount(m.id) } : null,
		llm: budget && { spent: Math.round(budget.spentMicro / 10000), limit: Math.round(budget.limitMicro / 10000), requests: budget.requests, models: c.llm.models.map((x) => ({ alias: x.alias, label: x.label })) },
		proxy: has('streamproxy') ? { active: tunnel?.status === 'active', edges: c.edges.map((e) => ({ id: e.id, ips: [e.ipv4, e.ipv6].filter(Boolean) as string[] })) } : null,
		domains: domainsOf(m.id).map((d) => ({ name: d.name, kind: d.kind, status: d.status, primary: !!d.is_primary, expires: d.expires_at, dns: dnsOf(d.name) })),
		backup: has('backup') ? { quota: b?.quota_gb, host: b?.host, user: b?.username, ready: !!b, machines: b ? machines.filter((x) => (JSON.parse(b.authorized_machines) as string[]).includes(x.id)).map((x) => x.label) : [] } : null,
		mail: has('mail') ? { address: box?.address, waiting: !box && !!all("SELECT 1 FROM jobs WHERE dedupe = ? AND status <> 'done'", `mail.provision|${m.id}`).length } : null,
		orders: ordersOf(m.id).map((o) => ({ id: o.id, status: o.status, kind: o.kind, total: o.total, at: o.paid_at ?? o.created_at, tracking: o.tracking })),
		payments: [
			...ordersOf(m.id).filter((o) => o.paid_at).map((o) => ({ ref: o.id, at: o.paid_at!, amount: o.total })),
			...all<{ ref: string; at: string; amount: number }>("SELECT description AS ref, date AS at, amount FROM ledger_entries WHERE source = 'stripe' AND kind = 'income' AND source_ref LIKE 'invoice:%' AND counterparty = ?", m.email)
		].sort((a, b) => (a.at < b.at ? 1 : -1)),
		portal: !!stripe() && !!m.stripe_customer_id
	};
};

type Do = (m: Member, f: FormData, e: RequestEvent) => unknown;
/** Every action needs a signed-in member; the form fields never say who that is. */
const mine = (fn: Do) => async (event: RequestEvent) => {
	const { member } = event.locals;
	if (!member) redirect(303, '/account/login');
	return (await fn(member, await event.request.formData(), event)) as Record<string, unknown> | undefined;
};
const bad = (section: string, problem: string) => fail(400, { section, problem });

export const actions = {
	pair: mine((m, f) => {
		if (!allow(`pair:${m.id}`, 20, 3600)) return bad('servers', 'many');
		const label = text(f, 'label', 60) || 'Neo';
		feature('pair_server');
		return { pair: { label, token: createPairing(m.id, label) } };
	}),
	public: mine((m, f) => setPublicMachine(m, text(f, 'id'))),
	revoke: mine((m, f) => revokeMachine(m.id, text(f, 'id'))),
	reveal: mine((m, f) => {
		if (f.get('what') === 'mail') {
			const b = mailboxOf(m.id);
			return b ? { mailLogin: { user: b.address, password: b.password, imap: `${b.imapHost}:${b.imapPort}`, smtp: `${b.smtpHost}:${b.smtpPort}` } } : undefined;
		}
		const a = vpnAccount(m.id);
		return a ? { vpnLogin: { user: a.username, password: a.password } } : undefined;
	}),
	external: mine(async (m, f) => {
		const e = addExternalDomain(m.id, text(f, 'domain', 253));
		if (e) return bad('domains', e);
		await runJobs();
	}),
	primary: mine((m, f) => setPrimaryDomain(m.id, text(f, 'domain', 253))),
	mailbox: mine(async (m, f) => {
		const e = requestMailbox(m.id, text(f, 'local', 64), text(f, 'domain', 253));
		if (e) return bad('mail', e);
		await runJobs();
	}),
	topup: mine((_, f, { cookies }) => {
		writeCart(cookies, { ...readCart(cookies), topup: f.get('amount') === '1000' ? 1000 : 500 });
		redirect(303, '/checkout');
	}),
	renew: mine((m, f, { cookies }) => {
		const name = text(f, 'domain', 253);
		if (!domainsOf(m.id).some((d) => d.name === name && d.kind === 'registered')) return bad('domains', 'invalid');
		const cart = readCart(cookies);
		writeCart(cookies, { ...cart, renewals: [...cart.renewals, name] });
		redirect(303, '/checkout');
	}),
	cancel: mine(async (m, f) => {
		try {
			await cancelService(m.id, text(f, 'id'));
		} catch {
			return bad('services', 'stripe');
		}
	}),
	portal: mine(async (m) => {
		const s = stripe();
		if (!s || !m.stripe_customer_id) return bad('billing', 'stripe');
		let url: string;
		try {
			url = (await s.billingPortal.sessions.create({ customer: m.stripe_customer_id, return_url: `${config().siteUrl}/account#billing`, locale: m.lang })).url;
		} catch {
			return bad('billing', 'stripe');
		}
		redirect(303, url, { external: [new URL(url).origin] });
	}),
	logout: mine((_, __, { cookies }) => {
		endSession(cookies.get('hc_session') ?? '');
		cookies.delete('hc_session', { path: '/' });
		redirect(303, '/');
	})
} satisfies Actions;
