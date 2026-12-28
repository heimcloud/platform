import { beforeEach, expect, test } from 'vitest';
import { buildManifest, createPairing, enroll, heartbeat, inspect, machineByToken, revokeMachine, setPublicMachine } from '../src/lib/server/agent.ts';
import { all, get, run } from '../src/lib/server/db.ts';
import { createTestBundle, enrollFake, fakeHostKey } from '../src/lib/server/dev.ts';
import { listJobs, runJobs } from '../src/lib/server/jobs.ts';
import { memberById } from '../src/lib/server/members.ts';
import { addExternalDomain, completeJob, machinesOf, pasteWireguard, saveVpnAccount, slotOf, provision } from '../src/lib/server/provision.ts';
import { fresh, member } from './setup.ts';

beforeEach(() => void fresh());
const value = (m: ReturnType<typeof buildManifest>, svc: string, path: string, legacy = false) =>
	(((legacy ? m.services[svc].legacy_patches : m.services[svc].patches) ?? []) as any[]).find((p) => p.set.path.join('.') === path)?.set.value;

test('a pairing token works once and only while valid', () => {
	const m = member();
	const body = { pairing_token: createPairing(m.id, 'Home NAS'), hostname: 'nas', ssh_host_public_key: fakeHostKey('nas'), neo_version: '26.11', plugin_prefix: '' };
	const r = enroll(body);
	expect(r).toMatchObject({ ok: true, member_slug: m.slug, mode: 'dev' });
	expect(enroll(body)).toMatchObject({ ok: false, status: 401 });
	run("UPDATE pairing_tokens SET used_at = NULL, expires_at = '2020-01-01T00:00:00.000Z'");
	expect(enroll(body)).toMatchObject({ ok: false, status: 401 });
	expect(enroll({ ...body, ssh_host_public_key: 'ssh-ed25519 "; rm' })).toMatchObject({ ok: false, status: 400 });
	expect(JSON.stringify(all('SELECT * FROM machines'))).not.toContain((r as any).machine_token);
});
test('pairing the same server again keeps its id and VPN port, and the old token stops working', async () => {
	const m = member('mia@example.org', ['vpn-year']);
	const key = fakeHostKey('nas');
	const go = () => enroll({ pairing_token: createPairing(m.id, 'NAS'), hostname: 'nas', ssh_host_public_key: key }) as any;
	const a = go();
	await runJobs();
	const port = slotOf(a.machine_id)!.forwarded_port;
	const b = go();
	await runJobs();
	expect(b.machine_id).toBe(a.machine_id);
	expect(slotOf(b.machine_id)!.forwarded_port).toBe(port);
	expect(machineByToken(a.machine_token)).toBeUndefined();
	expect(machineByToken(b.machine_token)!.id).toBe(a.machine_id);
});
test('each server of each member gets its own keys, address and forwarded port', async () => {
	const ids: string[] = [];
	for (const who of ['a', 'b']) {
		const m = member(`${who}@example.org`, ['vpn-year']);
		for (let i = 0; i < 5; i++) ids.push(enrollFake(m.id, `box ${i}`, `${who}${i}`).machine_id);
	}
	await runJobs();
	const slots = ids.map((i) => slotOf(i)!);
	for (const k of ['forwarded_port', 'addresses', 'private_key', 'preshared_key'] as const) expect(new Set(slots.map((s) => s[k])).size).toBe(10);
	expect(slots.map((s) => s.forwarded_port).sort()).toEqual(Array.from({ length: 10 }, (_, i) => 41001 + i));
	const man = buildManifest(get('SELECT * FROM machines WHERE id = ?', ids[3])!);
	expect(Buffer.from(value(man, 'vpn', 'services.vpn.wireguardPrivateKey'), 'base64')).toHaveLength(32);
	expect(value(man, 'vpn', 'services.vpn.firewallVpnInputPorts')).toBe(String(slots[3].forwarded_port));
	expect(value(man, 'vpn', 'services.vpn.wireguardAddresses')).toMatch(/^10\.128\.\d+\.\d+\/32$/);
	// The sixth server of one member is over the AirVPN limit.
	enrollFake(memberById(get<any>('SELECT member_id FROM machines WHERE id = ?', ids[0])!.member_id)!.id, 'box 6', 'a6');
	await runJobs();
	expect(listJobs(['action'])[0].message).toContain('5 devices');
});
test('the full bundle produces every service with the exact Neo setting paths', async () => {
	fresh({ EDGE_SERVERS_JSON: JSON.stringify([{ id: 'neohq', host: '192.0.2.1', ipv4: '192.0.2.1', port: 2223 }, { id: 'edge-2', host: '192.0.2.2', ipv4: '192.0.2.2', port: 2300 }]) });
	const { memberId } = await createTestBundle();
	const [home, parents] = machinesOf(memberId);
	const man = buildManifest(home);
	expect(Object.fromEntries(Object.entries(man.services).map(([k, s]) => [k, s.enabled]))).toEqual({ streamproxy: true, vpn: true, llm: true, backup: true, domain: true, mail: true, reporter: true });
	const paths = man.services.streamproxy.patches.map((p: any) => p.set.path.join('.'));
	expect(paths).toContain('services.rathole.servers.heimcloud_neohq.remoteAddr');
	expect(value(man, 'streamproxy', 'services.rathole.servers.heimcloud_edge_2.port')).toBe(2300);
	expect(value(man, 'streamproxy', 'services.rathole.isWeb')).toBe(true);
	expect(value(man, 'streamproxy', 'services.rathole.isWeb', true)).toBe(true);
	expect(value(man, 'streamproxy', 'services.rathole.remoteAddr', true)).toBe('192.0.2.1');
	expect(value(man, 'llm', 'services.hermes.llm.baseUrl')).toBe('https://dev.heimcloud.site/v1');
	expect(value(man, 'llm', 'services.hermes.llm.provider')).toBe('custom');
	expect(value(man, 'backup', 'services.backup.destinations.heimcloud.target')).toBe('ssh');
	expect(value(man, 'backup', 'services.backup.destinations.heimcloud.format')).toBe('encrypted');
	expect(value(man, 'domain', 'services.swag.domain')).toMatch(/^familie-.*\.ch$/);
	expect(value(man, 'mail', 'services.mail.imapPort')).toBe(993);
	expect(value(man, 'reporter', 'services.reporter.token')).toMatch(/^replace-/);
	// The second server gets no tunnel, domain or webmail: they exist once.
	const second = buildManifest(parents);
	expect(second.services.streamproxy).toMatchObject({ enabled: false, reason: 'other_machine' });
	expect(second.services.domain.enabled || second.services.mail.enabled).toBe(false);
	expect(second.services.vpn.enabled && second.services.backup.enabled).toBe(true);
	setPublicMachine(memberById(memberId)!, parents.id);
	expect(buildManifest(machinesOf(memberId)[1]).services.streamproxy.enabled).toBe(true);
	expect(buildManifest(machinesOf(memberId)[0]).services.streamproxy.enabled).toBe(false);
	// Pages show masked secrets only.
	const shown = JSON.stringify(inspect(home));
	for (const s of Object.values(man.services)) for (const p of s.patches as any[]) if (s.secrets.includes(p.set.path.join('.'))) expect(shown).not.toContain(p.set.value);
});
test('config_hash stays the same until a setting changes; a heartbeat does not change it', async () => {
	const { memberId } = await createTestBundle();
	const read = () => machinesOf(memberId)[0];
	const h = buildManifest(read()).config_hash;
	expect(h).toMatch(/^[0-9a-f]{64}$/);
	heartbeat(read(), { applied_hash: h, status: 'ok', neo_version: '27.05', applied_services: ['vpn'], last_error: '' });
	expect(read()).toMatchObject({ applied_hash: h, neo_version: '27.05', last_error: null });
	expect(buildManifest(read()).config_hash).toBe(h);
	run('UPDATE machine_vpn_slots SET forwarded_port = 50123 WHERE machine_id = ?', read().id);
	expect(buildManifest(read()).config_hash).not.toBe(h);
});
test('a removed server loses access and frees its port; another one takes over', async () => {
	const { memberId } = await createTestBundle();
	const [a, b] = machinesOf(memberId);
	revokeMachine(memberId, a.id);
	expect(slotOf(a.id)).toBeUndefined();
	expect(machinesOf(memberId).map((m) => [m.id, m.is_public])).toEqual([[b.id, 1]]);
});
test('production without provider keys asks an admin and never invents credentials', async () => {
	fresh({ PLATFORM_MODE: 'prod' });
	const m = member('mia@example.org', ['vpn-year', 'streamproxy-year', 'backup-250']);
	expect(addExternalDomain(m.id, 'https://Home.Meier.ch/')).toBeNull();
	const machine = enroll({ pairing_token: createPairing(m.id, 'NAS'), hostname: 'nas', ssh_host_public_key: fakeHostKey('nas') }) as any;
	await runJobs();
	const open = Object.fromEntries(listJobs(['action']).map((j) => [j.kind, j]));
	expect(Object.keys(open).sort()).toEqual(['backup.provision', 'edge.sync', 'vpn.provision']);
	expect(open['edge.sync'].message).toContain('url = "home.meier.ch"');
	let man = buildManifest(machinesOf(m.id)[0]);
	expect(['vpn', 'streamproxy', 'backup'].map((s) => man.services[s].reason)).toEqual(['provisioning', 'provisioning', 'provisioning']);
	// The admin enters what they bought.
	expect(completeJob(open['backup.provision'].id, {})).toMatch(/host/);
	expect(completeJob(open['backup.provision'].id, { host: 'zh1.rsync.net', username: 'zh123' })).toBeNull();
	expect(completeJob(open['edge.sync'].id, {})).toBeNull();
	saveVpnAccount(m.id, { username: 'u', password: 'p', apiKey: '', devices: ['neo-1'], ports: [23456], expiresAt: null }, false);
	const k = Buffer.alloc(32, 7).toString('base64');
	expect(pasteWireguard(machine.machine_id, 'nonsense', 23456)).toMatch(/WireGuard/);
	expect(pasteWireguard(machine.machine_id, `[Interface]\nAddress = 10.128.4.5/32,fd7d::1/128\nPrivateKey = ${k}\n[Peer]\nPresharedKey = ${k}\n`, 23456)).toBeNull();
	provision(m.id, 'vpn');
	await runJobs();
	man = buildManifest(machinesOf(m.id)[0]);
	expect(['vpn', 'streamproxy', 'backup'].map((s) => man.services[s].enabled)).toEqual([true, true, true]);
	expect(value(man, 'vpn', 'services.vpn.wireguardAddresses')).toBe('10.128.4.5/32');
	expect(man.services.reporter.enabled).toBe(false);
});

test('the manifest fits the club plugin: secret flags on every change, prefixed webmail, servers without a host key', async () => {
	const { memberId } = await createTestBundle();
	const machine = get<any>('SELECT * FROM machines WHERE member_id = ? AND is_public = 1', memberId)!;
	const man = buildManifest(machine);
	for (const s of Object.values(man.services)) for (const p of [...s.patches, ...(s.legacy_patches ?? [])] as any[]) expect(p.set.secret).toBe(s.secrets.includes(p.set.path.join('.')) || p.set.path.join('.') === 'services.rathole.token');
	expect(man.services.vpn.patches.filter((p: any) => p.set.secret).map((p: any) => p.set.path.at(-1))).toEqual(['wireguardPresharedKey', 'wireguardPrivateKey']);
	expect(buildManifest({ ...machine, plugin_prefix: 'club' }).services.mail.patches.every((p: any) => p.set.path[1] === 'club-mail')).toBe(true);
	const pair = () => enroll({ pairing_token: createPairing(memberId, 'Pi'), hostname: 'pi', ssh_host_public_key: '' }) as any;
	const first = pair();
	expect(first.ok).toBe(true);
	expect(pair().machine_id).toBe(first.machine_id);
	expect(first.machine_id).not.toBe(machine.id);
});
