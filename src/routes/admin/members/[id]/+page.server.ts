import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { PLANS, type PlanId } from '#lib/catalog.ts';
import { buildManifest, createPairing, fingerprint, inspect, isOnline, revokeMachine } from '#lib/server/agent.ts';
import { ordersOf } from '#lib/server/checkout.ts';
import { isDev } from '#lib/server/config.ts';
import { get, run } from '#lib/server/db.ts';
import { enrollFake } from '#lib/server/dev.ts';
import { text } from '#lib/server/http.ts';
import { runJobs } from '#lib/server/jobs.ts';
import { entitlements, memberById, validEmail } from '#lib/server/members.ts';
import { edgeSnippet } from '#lib/server/providers/edge.ts';
import { VPN_DEVICES } from '#lib/server/providers/vpn.ts';
import { cancelService, domainsOf, endEntitlement, machinesOf, mailboxOf, pasteWireguard, provision, saveVpnAccount, slotOf, startEntitlement, tunnelOf, vpnAccount } from '#lib/server/provision.ts';

export const load: PageServerLoad = ({ params }) => {
	const m = memberById(params.id);
	if (!m) error(404, 'Member not found');
	const v = vpnAccount(m.id);
	const t = tunnelOf(m.id);
	return {
		member: m, services: entitlements(m.id), plans: Object.entries(PLANS).map(([id, p]) => ({ id, name: p.name.en, service: p.service })),
		machines: machinesOf(m.id).map((x) => {
			const s = slotOf(x.id);
			return { id: x.id, label: x.label, hostname: x.hostname, version: x.neo_version, online: isOnline(x), last: x.last_heartbeat_at, status: x.status, error: x.last_error, isPublic: !!x.is_public, applied: x.applied_hash, fingerprint: fingerprint(x.ssh_host_public_key), hash: inspect(x).hash, vpn: s && { device: s.device, port: s.forwarded_port, ip: s.addresses } };
		}),
		vpn: v && { username: v.username, hasKey: !!v.apiKey, devices: v.devices, ports: v.devices.map((_, i) => v.ports[i] ?? machinesOf(m.id).map((x) => slotOf(x.id)).find((s) => s?.slot === i)?.forwarded_port ?? null), expires: v.expiresAt?.slice(0, 10) ?? '', mock: v.mock }, slots: VPN_DEVICES,
		tunnel: t && { name: t.name, status: t.status, domains: t.synced }, domains: domainsOf(m.id), mailbox: mailboxOf(m.id)?.address ?? null, orders: ordersOf(m.id)
	};
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const f = await request.formData();
		const email = validEmail(text(f, 'email'));
		if (!email) return fail(400, { problem: 'This email address is not valid.' });
		if (get('SELECT 1 FROM members WHERE email = ? AND id <> ?', email, params.id)) return fail(400, { problem: 'Another member already uses this email address.' });
		run('UPDATE members SET email = ?, name = ?, lang = ?, notes = ? WHERE id = ?', email, text(f, 'name', 120), f.get('lang') === 'en' ? 'en' : 'de', text(f, 'notes', 4000), params.id);
		return { ok: 'Member saved.' };
	},
	grant: async ({ params, request }) => {
		const plan = text(await request.formData(), 'plan');
		if (!(plan in PLANS)) return fail(400, { problem: 'Choose a plan.' });
		const s = PLANS[plan as PlanId].service;
		if (entitlements(params.id).some((e) => e.service === s)) return fail(400, { problem: 'This member already has this service. End it first.' });
		startEntitlement({ memberId: params.id, plan: plan as PlanId, source: 'manual' });
		await runJobs();
		return { ok: 'Service switched on. It is free of charge and renews until you end it.' };
	},
	cancel: async ({ params, request }) => {
		try {
			await cancelService(params.id, text(await request.formData(), 'id'));
		} catch (e) {
			return fail(502, { problem: `Stripe did not accept the cancellation: ${(e as Error).message}` });
		}
		return { ok: 'The service ends with the paid period.' };
	},
	end: async ({ params, request }) => {
		const id = text(await request.formData(), 'id');
		const e = entitlements(params.id).find((x) => x.id === id);
		if (!e) return fail(400, { problem: 'This service has already ended.' });
		if (e.stripe_subscription_id) return fail(400, { problem: 'Stripe still charges for this service. Cancel it at the end of the period, or cancel the subscription in Stripe.' });
		const after: (() => Promise<unknown>)[] = [];
		endEntitlement(id, after);
		for (const f of after) await f();
		await runJobs();
		return { ok: 'Service ended.' };
	},
	pair: async ({ params, request }) => ({ token: createPairing(params.id, text(await request.formData(), 'label', 60) || 'Neo') }),
	fake: async ({ params, request }) => {
		if (!isDev()) error(404);
		const label = text(await request.formData(), 'label', 60) || 'Test Box';
		enrollFake(params.id, label, label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'test-box');
		await runJobs();
		return { ok: 'Simulated server enrolled.' };
	},
	revoke: async ({ params, request }) => {
		revokeMachine(params.id, text(await request.formData(), 'id'));
		return { ok: 'Server disconnected.' };
	},
	manifest: async ({ params, request }) => {
		const id = text(await request.formData(), 'id');
		const m = machinesOf(params.id).find((x) => x.id === id);
		return m ? { manifest: { id, json: JSON.stringify(buildManifest(m), null, 2) } } : fail(404, { problem: 'This server is not enrolled any more.' });
	},
	tunnel: ({ params }) => {
		const t = tunnelOf(params.id);
		const domains = domainsOf(params.id).filter((d) => d.status === 'active').map((d) => d.name);
		return t && domains.length ? { snippet: edgeSnippet({ name: t.name, token: t.token, domains }, true) } : fail(400, { problem: 'The tunnel needs an active domain first.' });
	},
	vpn: async ({ params, request }) => {
		const f = await request.formData();
		const have = vpnAccount(params.id);
		const username = text(f, 'username'), password = text(f, 'password') || have?.password || '', apiKey = text(f, 'api_key', 400) || have?.apiKey || '';
		const devices: string[] = [], ports: number[] = [];
		for (let i = 0; i < VPN_DEVICES; i++) {
			const d = text(f, `device_${i}`, 60), p = Number(text(f, `port_${i}`, 5));
			if (!p) continue;
			if (!d || !Number.isInteger(p) || p < 2048 || p > 65535) return fail(400, { problem: `Device ${i + 1} needs a name and a port from 2048 to 65535.` });
			devices.push(d);
			ports.push(p);
		}
		if (!username || !password || !apiKey) return fail(400, { problem: 'Enter the username, the password and the API key.' });
		if (new Set(ports).size !== ports.length) return fail(400, { problem: 'Each device needs its own port.' });
		const expires = text(f, 'expires', 10);
		saveVpnAccount(params.id, { username, password, apiKey, devices, ports, expiresAt: /^\d{4}-\d\d-\d\d$/.test(expires) ? `${expires}T00:00:00.000Z` : null }, isDev());
		provision(params.id, 'vpn');
		await runJobs();
		const j = get<{ status: string; message: string | null }>("SELECT status, message FROM jobs WHERE kind = 'vpn.provision' AND member_id = ?", params.id);
		return j?.status === 'action' ? fail(400, { problem: `Account saved. ${j.message}` }) : { ok: `Account saved. ${j?.message ?? ''}` };
	},
	conf: async ({ params, request }) => {
		const f = await request.formData();
		const id = text(f, 'id');
		if (!machinesOf(params.id).some((x) => x.id === id)) return fail(400, { problem: 'This server is not enrolled any more.' });
		const problem = pasteWireguard(id, text(f, 'conf', 4000), Number(text(f, 'port', 5)));
		if (problem) return fail(400, { problem });
		provision(params.id, 'vpn');
		await runJobs();
		return { ok: 'WireGuard config saved.' };
	}
};
