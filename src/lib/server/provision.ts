import { TLDS, normalizeHost, plan, tldOf, type PlanId, type ServiceId, type Text } from '#lib/catalog.ts';
import { stripe } from './checkout.ts';
import { config, isDev } from './config.ts';
import { seal, sha256, token, uid, unseal } from './crypto.ts';
import { all, get, run, tx } from './db.ts';
import { closeJob, enqueue, handlers, jobById } from './jobs.ts';
import { book } from './ledger.ts';
import { mails, send } from './mail.ts';
import { entitled, memberById, type Entitlement } from './members.ts';
import { backup, edge, mailhost, registrar, vpn } from './providers/index.ts';
import { NeedsAdmin, type DnsRecord, type VpnAccount, type VpnConfig } from './providers/types.ts';
import { parseWireguard, VPN_DEVICES } from './providers/vpn.ts';
import { addDays, nextPeriod, now, today } from './time.ts';
import { bookOrder } from './workbench.ts';

export const SERVICE_NAMES: Record<ServiceId, Text> = {
	streamproxy: { de: 'Öffentlicher Zugang', en: 'Public Access' }, llm: { de: 'KI-Guthaben', en: 'AI credit' }, vpn: { de: 'VPN', en: 'VPN' },
	backup: { de: 'Offsite-Backup', en: 'Offsite backup' }, mail: { de: 'Managed Mail', en: 'Managed mail' }
};
export interface Machine {
	id: string; member_id: string; label: string; hostname: string; ssh_host_public_key: string; neo_version: string; plugin_prefix: string; is_public: number;
	applied_hash: string | null; applied_services: string; status: string; last_error: string | null; last_heartbeat_at: string | null; enrolled_at: string; revoked_at: string | null;
}
export interface Domain { id: string; name: string; member_id: string; order_id: string | null; kind: 'registered' | 'external'; status: 'pending' | 'active' | 'expired' | 'failed'; price: number; is_primary: number; expires_at: string | null; reminded_for: string | null; mock: number }
export interface VpnSlot { machine_id: string; slot: number; device: string; private_key: string; preshared_key: string; addresses: string; countries: string; forwarded_port: number; mock: number }

export const machinesOf = (memberId: string) => all<Machine>('SELECT * FROM machines WHERE member_id = ? AND revoked_at IS NULL ORDER BY enrolled_at', memberId);
export const domainsOf = (memberId: string) => all<Domain>('SELECT * FROM domains WHERE member_id = ? ORDER BY is_primary DESC, created_at', memberId);
export const activeDomains = (memberId: string) => domainsOf(memberId).filter((d) => d.status === 'active');
export const slotOf = (machineId: string) => get<VpnSlot>('SELECT * FROM machine_vpn_slots WHERE machine_id = ?', machineId);
export const machineName = (m: Machine) => (m.hostname || m.label).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || m.id.slice(4, 12).toLowerCase();

// ── Entitlements ─────────────────────────────────────────────────────────────

export function startEntitlement(o: { memberId: string; orderId?: string | null; plan: PlanId; source: string; subscription?: string | null; item?: string | null; periodEnd?: string }): string {
	const p = plan(o.plan);
	const existing = entitled(o.memberId, p.service);
	if (existing) {
		// Paid twice (two browser tabs). Keep one service running and tell an admin.
		enqueue('admin.note', { text: `${memberById(o.memberId)?.email} paid for ${SERVICE_NAMES[p.service].en} twice (order ${o.orderId}). Cancel the extra subscription ${o.subscription ?? ''} in Stripe and refund it.` }, { member: o.memberId, key: `twice:${o.orderId}:${o.plan}` });
		return existing.id;
	}
	const id = uid('ent');
	run(`INSERT INTO entitlements (id, member_id, order_id, service, plan, price, interval, status, period_end, stripe_subscription_id, stripe_item_id, source, created_at)
	     VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?)`, id, o.memberId, o.orderId, p.service, o.plan, p.price, p.interval, o.periodEnd ?? nextPeriod(now(), p.interval), o.subscription, o.item, o.source, now());
	provision(o.memberId, p.service);
	return id;
}

export function provision(memberId: string, service: ServiceId) {
	if (service === 'llm') ensureLlmKey(memberId);
	if (service === 'streamproxy') syncEdge(memberId);
	if (service === 'vpn') enqueue('vpn.provision', { member: memberId }, { member: memberId, key: memberId, again: true });
	if (service === 'backup') enqueue('backup.provision', { member: memberId }, { member: memberId, key: memberId, again: true });
	// Mail waits until the member has chosen an address.
}
export const syncEdge = (memberId: string) => enqueue('edge.sync', { member: memberId }, { member: memberId, key: memberId, again: true });
export const syncDns = (d: Domain) => enqueue('dns.sync', { domain: d.name }, { member: d.member_id, key: d.name, again: true });

export function endEntitlement(id: string, after: (() => Promise<unknown>)[] = []) {
	const e = get<Entitlement>("SELECT * FROM entitlements WHERE id = ? AND status <> 'ended'", id);
	if (!e) return;
	run("UPDATE entitlements SET status = 'ended', ended_at = ? WHERE id = ?", now(), id);
	const m = memberById(e.member_id)!;
	if (e.service === 'llm') run('DELETE FROM llm_keys WHERE member_id = ?', m.id);
	if (e.service === 'streamproxy') enqueue('edge.remove', { member: m.id }, { member: m.id, key: m.id, again: true });
	if (e.service === 'backup') enqueue('backup.delete', { member: m.id }, { member: m.id, key: m.id, again: true, after: addDays(now(), 30) });
	if (e.service === 'vpn') {
		run('DELETE FROM machine_vpn_slots WHERE member_id = ?', m.id);
		if (!isDev()) enqueue('admin.note', { text: `The AirVPN service of ${m.email} has ended. Do not renew that AirVPN account.` }, { member: m.id, key: `vpn-end:${e.id}` });
	}
	if (e.service === 'mail' && !isDev()) enqueue('admin.note', { text: `The mail service of ${m.email} has ended. Close the mailbox at the mail host.` }, { member: m.id, key: `mail-end:${e.id}` });
	after.push(() => send({ to: m.email, ...mails.serviceEnded(SERVICE_NAMES[e.service][m.lang], e.service === 'backup')(m.lang) }));
}

/** Ends one service at the close of its paid period. */
export async function cancelService(memberId: string, entitlementId: string) {
	const e = get<Entitlement>("SELECT * FROM entitlements WHERE id = ? AND member_id = ? AND status IN ('active','past_due')", entitlementId, memberId);
	if (!e) return;
	const s = stripe();
	let item = e.stripe_item_id;
	if (s && e.stripe_subscription_id) {
		const sub = await s.subscriptions.retrieve(e.stripe_subscription_id, { expand: ['items.data.price.product'] });
		const mine = sub.items.data.find((i) => i.id === item || (i.price.product as any)?.metadata?.sku === e.plan);
		if (mine && sub.items.data.length > 1) {
			// Other services share the subscription: take only this one off it.
			await s.subscriptionItems.del(mine.id, { proration_behavior: 'none' });
			item = null;
		} else await s.subscriptions.update(sub.id, { cancel_at_period_end: true });
	} else item = null;
	run("UPDATE entitlements SET status = 'cancelling', stripe_item_id = ? WHERE id = ?", item, e.id);
}

export function ensureLlmKey(memberId: string): string {
	const have = get<{ key_sealed: string }>('SELECT key_sealed FROM llm_keys WHERE member_id = ?', memberId);
	if (have) return unseal(have.key_sealed);
	const key = token('hc_llm_', 30);
	run('INSERT INTO llm_keys (member_id, key_hash, key_sealed, created_at) VALUES (?,?,?,?)', memberId, sha256(key), seal(key), now());
	return key;
}

// ── AirVPN ───────────────────────────────────────────────────────────────────

export function vpnAccount(memberId: string): (VpnAccount & { mock: boolean }) | null {
	const r = get<any>('SELECT * FROM vpn_accounts WHERE member_id = ?', memberId);
	return r ? { username: r.username, password: unseal(r.password), apiKey: unseal(r.api_key), devices: JSON.parse(r.devices), ports: JSON.parse(r.ports), expiresAt: r.expires_at, mock: !!r.mock } : null;
}
export function saveVpnAccount(memberId: string, a: VpnAccount, mock: boolean) {
	run(`INSERT INTO vpn_accounts (member_id, username, password, api_key, devices, ports, expires_at, mock, updated_at) VALUES (?,?,?,?,?,?,?,?,?)
	     ON CONFLICT (member_id) DO UPDATE SET username = excluded.username, password = excluded.password, api_key = excluded.api_key, devices = excluded.devices, ports = excluded.ports, expires_at = excluded.expires_at, mock = excluded.mock, updated_at = excluded.updated_at`,
	memberId, a.username, seal(a.password), a.apiKey ? seal(a.apiKey) : '', JSON.stringify(a.devices), JSON.stringify(a.ports), a.expiresAt, mock, now());
}
function saveSlot(m: Machine, slot: number, c: VpnConfig, mock: boolean) {
	run(`INSERT INTO machine_vpn_slots (machine_id, member_id, slot, device, private_key, preshared_key, addresses, countries, forwarded_port, mock, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
	     ON CONFLICT (machine_id) DO UPDATE SET device = excluded.device, private_key = excluded.private_key, preshared_key = excluded.preshared_key, addresses = excluded.addresses, countries = excluded.countries, forwarded_port = excluded.forwarded_port`,
	m.id, m.member_id, slot, c.device, seal(c.privateKey), seal(c.presharedKey), c.addresses, c.countries, c.port, mock, now());
}
const freeSlot = (memberId: string) => {
	const used = new Set(all<{ slot: number }>('SELECT slot FROM machine_vpn_slots WHERE member_id = ?', memberId).map((s) => s.slot));
	return Array.from({ length: VPN_DEVICES }, (_, i) => i).find((i) => !used.has(i));
};
handlers['vpn.provision'] = async ({ member }) => {
	if (!entitled(member, 'vpn')) return 'The service has ended.';
	const m = memberById(member)!;
	const p = vpn();
	let acc: VpnAccount | null = vpnAccount(member);
	if (!acc) saveVpnAccount(member, (acc = await p.createAccount(m)), p.mode === 'mock');
	let n = 0;
	for (const machine of machinesOf(member)) {
		if (slotOf(machine.id)) continue;
		const slot = freeSlot(member);
		if (slot === undefined) throw new NeedsAdmin(`${m.email} has more than ${VPN_DEVICES} Neo servers. An AirVPN account covers ${VPN_DEVICES} devices, so "${machine.label}" gets no VPN.`);
		saveSlot(machine, slot, await p.createConfig(acc, machine, slot), p.mode === 'mock');
		n++;
	}
	return `${n} WireGuard config(s) created.`;
};
/** Fallback when the generator fails: an admin pastes the .conf from airvpn.org. */
export function pasteWireguard(machineId: string, conf: string, port: number): string | null {
	const machine = get<Machine>('SELECT * FROM machines WHERE id = ? AND revoked_at IS NULL', machineId);
	const parsed = parseWireguard(conf);
	if (!machine) return 'This server is not enrolled any more.';
	if (!parsed) return 'This is no WireGuard config with PrivateKey, PresharedKey and an IPv4 Address.';
	if (!Number.isInteger(port) || port < 2048 || port > 65535) return 'AirVPN forwards ports from 2048 to 65535.';
	const slot = slotOf(machineId)?.slot ?? freeSlot(machine.member_id);
	if (slot === undefined) return `All ${VPN_DEVICES} devices are in use.`;
	const device = vpnAccount(machine.member_id)?.devices[slot] ?? `neo-${slot + 1}`;
	try {
		saveSlot(machine, slot, { ...parsed, device, port, countries: config().airvpn.countries }, false);
	} catch (e) {
		if (/UNIQUE/.test((e as Error).message)) return 'Another server already uses this port or address.';
		throw e;
	}
	return null;
}

// ── Streamproxy ──────────────────────────────────────────────────────────────

export function tunnelOf(memberId: string) {
	const t = get<{ name: string; token: string; status: string; synced_domains: string }>('SELECT * FROM tunnels WHERE member_id = ?', memberId);
	return t ? { ...t, token: unseal(t.token), synced: JSON.parse(t.synced_domains) as string[] } : null;
}
handlers['edge.sync'] = async ({ member }) => {
	if (!entitled(member, 'streamproxy')) return 'The service has ended.';
	const m = memberById(member)!;
	if (!tunnelOf(member)) run("INSERT INTO tunnels (member_id, name, token, status, updated_at) VALUES (?,?,?,'waiting',?)", member, m.slug, seal(token('', 32)), now());
	const t = tunnelOf(member)!;
	const domains = activeDomains(member).map((d) => d.name);
	if (!domains.length) return 'Waiting for a domain.';
	if (t.status !== 'active' || domains.join() !== t.synced.join()) {
		await edge().apply({ name: t.name, token: t.token, domains });
		edgeDone(member, domains);
	}
	for (const d of activeDomains(member)) syncDns(d);
	return `Tunnel ${t.name} serves ${domains.join(', ')}.`;
};
function edgeDone(member: string, domains: string[]) {
	run("UPDATE tunnels SET status = 'active', synced_domains = ?, updated_at = ? WHERE member_id = ?", JSON.stringify(domains), now(), member);
}
handlers['edge.remove'] = async ({ member }) => {
	if (entitled(member, 'streamproxy')) return 'Bought again meanwhile, so it stays.';
	const t = tunnelOf(member);
	if (!t) return;
	if (t.synced.length) await edge().remove({ name: t.name });
	dropTunnel(member);
};
function dropTunnel(member: string) {
	run('DELETE FROM tunnels WHERE member_id = ?', member);
	for (const d of activeDomains(member)) syncDns(d);
}

// ── Domains and DNS ──────────────────────────────────────────────────────────

export function desiredDns(d: Domain): DnsRecord[] {
	const out: DnsRecord[] = [];
	if (entitled(d.member_id, 'streamproxy'))
		for (const e of config().edges)
			for (const name of ['@', '*']) {
				if (e.ipv4) out.push({ type: 'A', name, value: e.ipv4 });
				if (e.ipv6) out.push({ type: 'AAAA', name, value: e.ipv6 });
			}
	const box = mailboxOf(d.member_id);
	if (box?.domain === d.name && entitled(d.member_id, 'mail')) out.push(...box.dns);
	return out;
}
handlers['dns.sync'] = async ({ domain }) => {
	const d = get<Domain>('SELECT * FROM domains WHERE name = ?', domain);
	if (!d || d.status !== 'active') return 'The domain is not active.';
	const records = desiredDns(d);
	if (d.kind === 'registered') await registrar().applyDns(d.name, records);
	saveDns(d, records);
	return `${records.length} record(s).`;
};
function saveDns(d: Domain, records: DnsRecord[]) {
	const state = d.kind === 'external' ? 'manual' : isDev() ? 'simulated' : 'live';
	tx(() => {
		run('DELETE FROM dns_records WHERE domain = ?', d.name);
		for (const r of records) run('INSERT INTO dns_records (domain, type, name, value, priority, ttl, state, updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', d.name, r.type, r.name, r.value, r.priority, r.ttl ?? 3600, state, now());
	});
}
export const dnsOf = (domain: string) => all<{ type: string; name: string; value: string; priority: number | null; ttl: number; state: string }>('SELECT * FROM dns_records WHERE domain = ? ORDER BY type, name, priority, value', domain);

function domainActive(name: string, expiresAt: string, orderId: string) {
	const d = get<Domain>('SELECT * FROM domains WHERE name = ?', name);
	if (!d) return;
	run("UPDATE domains SET status = 'active', expires_at = ?, mock = ? WHERE id = ?", expiresAt, isDev(), d.id);
	book({ kind: 'expense', category: 'domain_cost', description: `Domain ${name}, 1 Jahr`, amount: TLDS[tldOf(name)]?.cost ?? 0, counterparty: 'Hosttech', source: 'domain', ref: `domain:${orderId}:${name}`, estimated: true });
	syncDns(d);
	syncEdge(d.member_id);
}
handlers['domain.register'] = async ({ domain, order }) => {
	const d = get<Domain>('SELECT * FROM domains WHERE name = ?', domain);
	if (!d || d.order_id !== order) throw new NeedsAdmin(`${domain} was paid in order ${order}, but the name already belongs to another member here. Refund it.`);
	if (d.status === 'active') return 'Already active.';
	const { expiresAt } = await registrar().register(domain);
	domainActive(domain, expiresAt, order);
	return `Registered until ${expiresAt.slice(0, 10)}.`;
};
handlers['domain.renew'] = async ({ domain, order }) => {
	const d = get<Domain>('SELECT * FROM domains WHERE name = ?', domain);
	if (!d) throw new NeedsAdmin(`Order ${order} renews ${domain}, which is not in the list of domains. Refund it.`);
	const { expiresAt } = await registrar().renew(domain, d.expires_at ?? now());
	domainActive(domain, expiresAt, order);
	return `Renewed until ${expiresAt.slice(0, 10)}.`;
};
export function addExternalDomain(memberId: string, input: string): string | null {
	const name = normalizeHost(input);
	if (!name) return 'invalid';
	if (get('SELECT 1 FROM domains WHERE name = ?', name)) return 'exists';
	run("INSERT INTO domains (id, name, member_id, kind, status, is_primary, mock, created_at) VALUES (?,?,?,'external','active', NOT EXISTS (SELECT 1 FROM domains WHERE member_id = ? AND is_primary = 1), 0, ?)", uid('dom'), name, memberId, memberId, now());
	const d = get<Domain>('SELECT * FROM domains WHERE name = ?', name)!;
	syncDns(d);
	syncEdge(memberId);
	return null;
}

// ── Backup ───────────────────────────────────────────────────────────────────

export const backupOf = (memberId: string) => get<{ target: 'ssh' | 'store'; host: string; username: string; extra_options: string; quota_gb: number; authorized_machines: string; mock: number }>('SELECT * FROM backup_accounts WHERE member_id = ?', memberId);
const backupMachines = (memberId: string) => machinesOf(memberId).filter((m) => m.ssh_host_public_key);
export function saveBackup(memberId: string, a: { target: 'ssh' | 'store'; host: string; username: string; extraOptions: string }, mock: boolean) {
	const quota = plan((entitled(memberId, 'backup')?.plan ?? 'backup-250') as PlanId).quotaGb ?? 250;
	run(`INSERT INTO backup_accounts (member_id, target, host, username, extra_options, quota_gb, authorized_machines, mock, updated_at) VALUES (?,?,?,?,?,?,?,?,?)
	     ON CONFLICT (member_id) DO UPDATE SET target = excluded.target, host = excluded.host, username = excluded.username, extra_options = excluded.extra_options, quota_gb = excluded.quota_gb, authorized_machines = excluded.authorized_machines, updated_at = excluded.updated_at`,
	memberId, a.target, a.host, a.username, a.extraOptions, quota, JSON.stringify(backupMachines(memberId).map((m) => m.id)), mock, now());
}
handlers['backup.provision'] = async ({ member }) => {
	const e = entitled(member, 'backup');
	if (!e) return 'The service has ended.';
	const machines = backupMachines(member);
	const quota = plan(e.plan as PlanId).quotaGb!;
	const have = backupOf(member);
	if (!machines.length) return 'Waiting for a Neo server.';
	if (have && have.quota_gb === quota && machines.every((m) => JSON.parse(have.authorized_machines).includes(m.id))) return 'Nothing to change.';
	const p = backup();
	saveBackup(member, await p.provision(memberById(member)!, quota, machines.map((m) => ({ machine: machineName(m), key: m.ssh_host_public_key }))), p.mode === 'mock');
	return `${quota} GB for ${machines.length} server(s).`;
};
handlers['backup.delete'] = async ({ member }) => {
	if (entitled(member, 'backup')) return 'Bought again meanwhile, so the backups stay.';
	if (!backupOf(member)) return;
	await backup().remove(memberById(member)!);
	run('DELETE FROM backup_accounts WHERE member_id = ?', member);
};

// ── Mail ─────────────────────────────────────────────────────────────────────

export function mailboxOf(memberId: string) {
	const b = get<any>('SELECT * FROM mailboxes WHERE member_id = ?', memberId);
	return b ? { domain: b.domain as string, address: b.address as string, password: unseal(b.password), imapHost: b.imap_host as string, imapPort: b.imap_port as number, smtpHost: b.smtp_host as string, smtpPort: b.smtp_port as number, dns: JSON.parse(b.dns) as DnsRecord[] } : null;
}
export function requestMailbox(memberId: string, localPart: string, domain: string): string | null {
	const local = localPart.trim().toLowerCase();
	if (!/^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/.test(local)) return 'invalid';
	if (!activeDomains(memberId).some((d) => d.name === domain)) return 'domain';
	if (!entitled(memberId, 'mail')) return 'service';
	if (mailboxOf(memberId)) return 'exists';
	enqueue('mail.provision', { member: memberId, local, domain }, { member: memberId, key: memberId, again: true });
	return null;
}
function saveMailbox(memberId: string, domain: string, b: { address: string; password: string; imapHost: string; imapPort: number; smtpHost: string; smtpPort: number; dns: DnsRecord[] }, mock: boolean) {
	run(`INSERT INTO mailboxes (member_id, domain, address, password, imap_host, imap_port, smtp_host, smtp_port, dns, status, mock, updated_at) VALUES (?,?,?,?,?,?,?,?,?,'active',?,?)
	     ON CONFLICT (member_id) DO UPDATE SET password = excluded.password, updated_at = excluded.updated_at`,
	memberId, domain, b.address, seal(b.password), b.imapHost, b.imapPort, b.smtpHost, b.smtpPort, JSON.stringify(b.dns), mock, now());
	syncDns(get<Domain>('SELECT * FROM domains WHERE name = ?', domain)!);
}
handlers['mail.provision'] = async ({ member, local, domain }) => {
	if (mailboxOf(member)) return 'The mailbox exists.';
	const p = mailhost();
	saveMailbox(member, domain, await p.createMailbox(domain, local, memberById(member)!.name), p.mode === 'mock');
	return `${local}@${domain}`;
};

// ── Orders and billing ───────────────────────────────────────────────────────

handlers['calendar.book'] = async ({ order, from }) => {
	const n = await bookOrder(order, from ? new Date(from) : new Date());
	return n.map((e) => `${e.title}: ${e.start.toISOString().slice(0, 16)}Z`).join('\n') || 'Nothing to book.';
};
handlers['stripe.renewals'] = async ({ customer, subscription, entitlements }) => {
	const s = stripe();
	if (!s) return 'No Stripe key: the renewal is not started (sandbox).';
	// The card or TWINT mandate the buyer just used pays the renewal too.
	const base = subscription ? await s.subscriptions.retrieve(subscription) : null;
	const method = typeof base?.default_payment_method === 'string' ? base.default_payment_method : base?.default_payment_method?.id;
	for (const id of entitlements as string[]) {
		const e = get<Entitlement>('SELECT * FROM entitlements WHERE id = ?', id);
		if (!e || e.status === 'ended' || e.stripe_subscription_id) continue;
		const product = `hc_${e.plan.replace(/-/g, '_')}`;
		await s.products.create({ id: product, name: plan(e.plan as PlanId).name.de, metadata: { sku: e.plan } }).catch((err) => {
			if (err.code !== 'resource_already_exists') throw err;
		});
		const sub = await s.subscriptions.create({
			customer, default_payment_method: method, off_session: true,
			items: [{ price_data: { currency: 'chf', product, unit_amount: e.price, recurring: { interval: 'year' } } }],
			// Already paid for the first year in the checkout.
			trial_end: Math.floor(Date.parse(e.period_end!) / 1000),
			metadata: { member_id: e.member_id, entitlement_id: e.id }
		}, { idempotencyKey: `renewal-${e.id}` });
		run('UPDATE entitlements SET stripe_subscription_id = ?, stripe_item_id = ? WHERE id = ?', sub.id, sub.items.data[0].id, e.id);
	}
	return `${entitlements.length} yearly renewal(s) set.`;
};
handlers['admin.note'] = async ({ text }) => {
	throw new NeedsAdmin(text);
};

/** Finishes a job a person did by hand, with what they found out. Returns an error text or null. */
export function completeJob(id: number, f: Record<string, string>): string | null {
	const j = jobById(id);
	if (!j || j.status === 'done') return 'This job is already done.';
	const p = JSON.parse(j.payload);
	switch (j.kind) {
		case 'domain.register':
		case 'domain.renew':
			if (!/^\d{4}-\d\d-\d\d$/.test(f.expires_at ?? '')) return 'Enter the expiry date of the domain.';
			domainActive(p.domain, `${f.expires_at}T00:00:00.000Z`, p.order);
			break;
		case 'edge.sync':
			edgeDone(p.member, activeDomains(p.member).map((d) => d.name));
			for (const d of activeDomains(p.member)) syncDns(d);
			break;
		case 'edge.remove':
			dropTunnel(p.member);
			break;
		case 'dns.sync': {
			const d = get<Domain>('SELECT * FROM domains WHERE name = ?', p.domain);
			if (d) saveDns(d, desiredDns(d));
			break;
		}
		case 'backup.provision': {
			const store = config().backupStore.url;
			if (!store && (!f.host || !f.username)) return 'Enter the host and the username.';
			saveBackup(p.member, store ? { target: 'store', host: store, username: '', extraOptions: '' } : { target: 'ssh', host: f.host.trim(), username: f.username.trim(), extraOptions: '' }, false);
			break;
		}
		case 'backup.delete':
			run('DELETE FROM backup_accounts WHERE member_id = ?', p.member);
			break;
		case 'mail.provision': {
			if (!f.password || !f.imap_host || !f.smtp_host) return 'Enter the password and both servers.';
			const dns = parseDnsLines(f.dns ?? '');
			if (typeof dns === 'string') return dns;
			saveMailbox(p.member, p.domain, { address: `${p.local}@${p.domain}`, password: f.password, imapHost: f.imap_host.trim(), imapPort: Number(f.imap_port) || 993, smtpHost: f.smtp_host.trim(), smtpPort: Number(f.smtp_port) || 465, dns }, false);
			break;
		}
		case 'vpn.provision':
			return 'Enter the AirVPN account on the member page. That finishes this job.';
	}
	closeJob(id, `Done by hand on ${today()}.`);
	return null;
}
/** One record per line: "MX @ 10 mail.example.com" or "TXT _dmarc v=DMARC1; p=none". */
export function parseDnsLines(input: string): DnsRecord[] | string {
	const out: DnsRecord[] = [];
	for (const line of input.split('\n').map((l) => l.trim()).filter(Boolean)) {
		const m = /^(A|AAAA|CNAME|MX|TXT)\s+(\S+)\s+(.+)$/i.exec(line);
		const mx = m && m[1].toUpperCase() === 'MX' ? /^(\d+)\s+(\S+)$/.exec(m[3]) : null;
		if (!m || (m[1].toUpperCase() === 'MX' && !mx)) return `Cannot read this DNS line: ${line}`;
		out.push(mx ? { type: 'MX', name: m[2], value: mx[2], priority: Number(mx[1]) } : { type: m[1].toUpperCase() as DnsRecord['type'], name: m[2], value: m[3] });
	}
	return out;
}
export const setPrimaryDomain = (memberId: string, name: string) => tx(() => {
	if (!activeDomains(memberId).some((d) => d.name === name)) return;
	run('UPDATE domains SET is_primary = 0 WHERE member_id = ?', memberId);
	run('UPDATE domains SET is_primary = 1 WHERE name = ?', name);
});
