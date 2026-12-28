import { createHash } from 'node:crypto';
import { config } from './config.ts';
import { ensureLlmKey } from './provision.ts';
import { sha256, token, uid, unseal } from './crypto.ts';
import { get, run, tx } from './db.ts';
import { entitled, memberById, type Member } from './members.ts';
import { activeDomains, backupOf, machineName, machinesOf, mailboxOf, provision, slotOf, tunnelOf, type Machine } from './provision.ts';
import { now } from './time.ts';

// The contract with github:heimcloud/club. docs/AGENT-API.md describes it.

/** What `neo settings patch` reads from stdin, plus `secret` on a set: the club plugin needs it to remove the setting later. */
export type Patch = { set: { path: string[]; value: unknown; secret: boolean } } | { unset: { path: string[]; secret: boolean } };
export interface ServiceConfig {
	enabled: boolean;
	/** Why a service is off: "off" | "provisioning" | "needs_domain" | "needs_mailbox" | "other_machine". */
	reason?: string;
	patches: Patch[];
	/** For Neo hosts whose rathole service has no `servers` option yet. */
	legacy_patches?: Patch[];
	/** Dotted paths of the values above that are secret. */
	secrets: string[];
}
export interface Manifest { version: 1; mode: 'prod' | 'dev'; machine_id: string; member_slug: string; config_hash: string; services: Record<string, ServiceConfig> }

const off = (reason: string): ServiceConfig => ({ enabled: false, reason, patches: [], secrets: [] });
/** Turns a settings tree under services.<name> into sorted patches. */
function patchesFor(service: string, values: Record<string, unknown>, secrets: string[], prefix: string[] = []): Patch[] {
	return Object.keys(values).sort().flatMap((k) => {
		const v = values[k];
		const path = [...prefix, k];
		return v && typeof v === 'object' && !Array.isArray(v) ? patchesFor(service, v as Record<string, unknown>, secrets, path) : [{ set: { path: ['services', service, ...path], value: v, secret: secrets.includes(path.join('.')) } }];
	});
}
const on = (service: string, values: Record<string, unknown>, secrets: string[] = [], legacy?: Record<string, unknown>): ServiceConfig => ({
	enabled: true, patches: patchesFor(service, values, secrets), ...(legacy ? { legacy_patches: patchesFor(service, legacy, secrets) } : {}), secrets: secrets.map((s) => `services.${service}.${s}`).sort()
});

export function buildManifest(machine: Machine): Manifest {
	const c = config();
	const m = memberById(machine.member_id)!;
	const domains = activeDomains(m.id);
	const primary = domains.find((d) => d.is_primary) ?? domains[0];
	const services: Record<string, ServiceConfig> = {};

	// One tunnel, one domain and one webmail per member. Two servers with the same
	// tunnel name would push each other out, so only the public one gets them.
	const t = tunnelOf(m.id);
	if (!entitled(m.id, 'streamproxy')) services.streamproxy = off('off');
	else if (!machine.is_public) services.streamproxy = off('other_machine');
	else if (!primary) services.streamproxy = off('needs_domain');
	else if (t?.status !== 'active') services.streamproxy = off('provisioning');
	else {
		const key = (id: string) => `heimcloud_${id.replace(/-/g, '_')}`;
		const [first] = c.edges;
		services.streamproxy = on('rathole',
			{ enabled: true, isWeb: true, servers: Object.fromEntries(c.edges.map((e) => [key(e.id), { enabled: true, remoteAddr: e.host, port: e.port, name: t.name, token: t.token }])) },
			['token', ...c.edges.map((e) => `servers.${key(e.id)}.token`)],
			{ enabled: true, isWeb: true, remoteAddr: first.host, port: first.port, name: t.name, token: t.token });
	}

	const slot = slotOf(machine.id);
	services.vpn = !entitled(m.id, 'vpn') ? off('off') : !slot ? off('provisioning') : on('vpn', {
		enabled: true, vpnServiceProvider: 'airvpn', wireguardPrivateKey: unseal(slot.private_key), wireguardPresharedKey: unseal(slot.preshared_key),
		wireguardAddresses: slot.addresses, serverCountries: slot.countries, firewallVpnInputPorts: String(slot.forwarded_port)
	}, ['wireguardPrivateKey', 'wireguardPresharedKey']);

	services.llm = !entitled(m.id, 'llm') ? off('off') : on('hermes', { llm: { provider: 'custom', baseUrl: `${c.siteUrl}/v1`, apiKey: ensureLlmKey(m.id), model: c.llm.defaultModel } }, ['llm.apiKey']);

	const b = backupOf(m.id);
	services.backup = !entitled(m.id, 'backup') ? off('off') : !b || !JSON.parse(b.authorized_machines).includes(machine.id) ? off('provisioning') : on('backup', {
		enabled: true,
		destinations: {
			heimcloud: b.target === 'ssh'
				? { enabled: true, target: 'ssh', format: 'encrypted', host: b.host, user: b.username, remotePath: machineName(machine), ...(b.extra_options ? { extraOptions: b.extra_options } : {}) }
				: { enabled: true, target: 'store', format: 'encrypted', storeUrl: b.host, storeClient: `${m.slug}-${machineName(machine)}`, remotePath: machineName(machine) }
		}
	});

	services.domain = !primary ? off('off') : !machine.is_public ? off('other_machine') : on('swag', { domain: primary.name, email: m.email });

	const box = mailboxOf(m.id);
	services.mail = !entitled(m.id, 'mail') ? off('off') : !box ? off('needs_mailbox') : !machine.is_public ? off('other_machine') : on(machine.plugin_prefix ? `${machine.plugin_prefix}-mail` : 'mail', {
		enabled: true, domain: box.domain, imapHost: box.imapHost, imapPort: box.imapPort, smtpHost: box.smtpHost, smtpPort: box.smtpPort
	});

	// "replace-" tells the reporter not to post, so a sandbox box stays quiet.
	const reporterToken = c.mode === 'dev' ? 'replace-sandbox-no-reports' : c.reporter.token;
	services.reporter = !reporterToken ? off('off') : on('reporter', { enabled: true, endpoint: c.reporter.endpoint, token: reporterToken, reporterId: `${m.slug}-${machine.id}` }, ['token']);

	return { version: 1, mode: c.mode, machine_id: machine.id, member_slug: m.slug, config_hash: sha256(canonical({ mode: c.mode, services })), services };
}
/** JSON with sorted keys: the same settings always give the same hash. */
export function canonical(v: unknown): string {
	if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
	if (v && typeof v === 'object') return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`).join(',')}}`;
	return JSON.stringify(v);
}

/** The manifest as flat rows with secrets masked, for the member and admin pages. */
export function inspect(machine: Machine) {
	const man = buildManifest(machine);
	const rows = (list: Patch[] | undefined, secrets: string[]) => (list ?? []).flatMap((p) => {
		if (!('set' in p)) return [];
		const path = p.set.path.join('.');
		const secret = secrets.includes(path);
		return [{ path, secret, value: secret ? `•••••••• (${String(p.set.value).length} characters)` : JSON.stringify(p.set.value) }];
	});
	return { hash: man.config_hash, services: Object.entries(man.services).map(([name, s]) => ({ name, enabled: s.enabled, reason: s.reason, rows: rows(s.patches, s.secrets) })) };
}

export function createPairing(memberId: string, label: string): string {
	const raw = token('hc_pair_', 24);
	run('DELETE FROM pairing_tokens WHERE expires_at < ?', now());
	run('INSERT INTO pairing_tokens (token_hash, member_id, label, expires_at) VALUES (?,?,?,?)', sha256(raw), memberId, label.trim().slice(0, 60) || 'Neo', new Date(Date.now() + 24 * 3600e3).toISOString());
	return raw;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const SSH_KEY = /^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(256|384|521)) [A-Za-z0-9+/]{40,}={0,3}( [^\r\n"\\]*)?$/;

export type EnrollResult = { ok: true; machine_id: string; machine_token: string; member_slug: string; mode: 'prod' | 'dev' } | { ok: false; status: number; error: string };
export function enroll(body: any): EnrollResult {
	const key = str(body?.ssh_host_public_key, 2000);
	const hostname = str(body?.hostname, 63);
	if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(hostname)) return { ok: false, status: 400, error: 'hostname is missing or not a host name' };
	// A server without an ed25519 host key sends none. Only the backup needs it.
	if (key && !SSH_KEY.test(key)) return { ok: false, status: 400, error: 'ssh_host_public_key is not an SSH public key' };
	const result = tx((): EnrollResult => {
		const pair = get<{ member_id: string; label: string }>('SELECT member_id, label FROM pairing_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?', sha256(str(body?.pairing_token, 200)), now());
		if (!pair) return { ok: false, status: 401, error: 'pairing_token is not valid any more. Create a new one in your account.' };
		run('UPDATE pairing_tokens SET used_at = ? WHERE token_hash = ?', now(), sha256(str(body.pairing_token, 200)));
		const machineToken = token('hc_machine_', 32);
		const keyId = key.split(' ').slice(0, 2).join(' ');
		// The same server paired again keeps its id, its VPN port and its backups.
		const known = machinesOf(pair.member_id).find((m) => m.ssh_host_public_key.split(' ').slice(0, 2).join(' ') === keyId && (key || m.hostname === hostname));
		const id = known?.id ?? uid('mach');
		if (known) run('UPDATE machines SET hostname = ?, neo_version = ?, plugin_prefix = ?, token_hash = ? WHERE id = ?', hostname, str(body.neo_version, 80), str(body.plugin_prefix, 30), sha256(machineToken), id);
		else run(`INSERT INTO machines (id, member_id, label, hostname, ssh_host_public_key, neo_version, plugin_prefix, token_hash, is_public, enrolled_at)
		          VALUES (?,?,?,?,?,?,?,?, NOT EXISTS (SELECT 1 FROM machines WHERE member_id = ? AND is_public = 1 AND revoked_at IS NULL), ?)`,
		id, pair.member_id, pair.label, hostname, key, str(body.neo_version, 80), str(body.plugin_prefix, 30), sha256(machineToken), pair.member_id, now());
		for (const s of ['vpn', 'backup'] as const) if (entitled(pair.member_id, s)) provision(pair.member_id, s);
		return { ok: true, machine_id: id, machine_token: machineToken, member_slug: memberById(pair.member_id)!.slug, mode: config().mode };
	});
	return result;
}
export const machineByToken = (raw: string | null) => (raw ? get<Machine>('SELECT * FROM machines WHERE token_hash = ? AND revoked_at IS NULL', sha256(raw)) : undefined);
export const bearer = (r: Request) => /^Bearer\s+(\S+)$/i.exec(r.headers.get('authorization') ?? '')?.[1] ?? null;

export function heartbeat(m: Machine, body: any) {
	const services = Array.isArray(body?.applied_services) ? body.applied_services.filter((s: unknown) => typeof s === 'string').slice(0, 30) : [];
	run('UPDATE machines SET last_heartbeat_at = ?, applied_hash = ?, status = ?, neo_version = COALESCE(NULLIF(?, \'\'), neo_version), applied_services = ?, last_error = ? WHERE id = ?',
		now(), str(body?.applied_hash, 64) || null, str(body?.status, 40) || 'ok', str(body?.neo_version, 80), JSON.stringify(services), str(body?.last_error, 2000) || null, m.id);
}
export function setPublicMachine(member: Member, id: string) {
	tx(() => {
		if (!get('SELECT 1 FROM machines WHERE id = ? AND member_id = ? AND revoked_at IS NULL', id, member.id)) return;
		run('UPDATE machines SET is_public = 0 WHERE member_id = ?', member.id);
		run('UPDATE machines SET is_public = 1 WHERE id = ?', id);
	});
}
export function revokeMachine(memberId: string, id: string) {
	tx(() => {
		if (!run('UPDATE machines SET revoked_at = ?, is_public = 0 WHERE id = ? AND member_id = ? AND revoked_at IS NULL', now(), id, memberId)) return;
		run('DELETE FROM machine_vpn_slots WHERE machine_id = ?', id);
		const next = machinesOf(memberId)[0];
		if (next && !machinesOf(memberId).some((m) => m.is_public)) run('UPDATE machines SET is_public = 1 WHERE id = ?', next.id);
	});
}
/** Live when it reported in the last 15 minutes; the club plugin reports every 5. */
export const isOnline = (m: Machine) => !!m.last_heartbeat_at && Date.now() - Date.parse(m.last_heartbeat_at) < 15 * 60000;
export function fingerprint(key: string): string {
	const b = key.split(' ')[1];
	return b ? `SHA256:${createHash('sha256').update(Buffer.from(b, 'base64')).digest('base64').replace(/=+$/, '')}` : '';
}
