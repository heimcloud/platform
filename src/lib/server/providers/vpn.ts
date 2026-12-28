import { config } from '../config.ts';
import { hmac } from '../crypto.ts';
import { get } from '../db.ts';
import { addMonths, now } from '../time.ts';
import { record } from './log.ts';
import { NeedsAdmin, type VpnAccount, type VpnConfig, type VpnProvider } from './types.ts';

export const VPN_DEVICES = 5;

export class MockAirVpnProvider implements VpnProvider {
	mode = 'mock' as const;
	async createAccount(m: { id: string; slug: string }): Promise<VpnAccount> {
		const acc: VpnAccount = {
			username: `sandbox_${m.slug.replace(/-/g, '_')}`,
			password: `sandbox-${hmac('vpn-pass', m.id).toString('base64url').slice(0, 16)}`,
			apiKey: `sandbox-${hmac('vpn-api', m.id).toString('hex').slice(0, 32)}`,
			devices: Array.from({ length: VPN_DEVICES }, (_, i) => `neo-${i + 1}`),
			ports: [],
			expiresAt: addMonths(now(), 12)
		};
		record('airvpn', 'mock', 'createAccount', { member: m.slug, plan: '1 year' }, acc);
		return acc;
	}
	async createConfig(acc: VpnAccount, machine: { id: string; label: string }, slot: number): Promise<VpnConfig> {
		// Real key format: 32 bytes, clamped like every Curve25519 private key.
		const priv = hmac('wg-private', machine.id);
		priv[0] &= 248;
		priv[31] = (priv[31] & 127) | 64;
		// One counter over all members: every machine gets its own port and address.
		const n = get<{ n: number }>('SELECT COALESCE(MAX(forwarded_port), 41000) + 1 AS n FROM machine_vpn_slots')!.n;
		const i = n - 41000;
		const cfg: VpnConfig = {
			device: acc.devices[slot],
			privateKey: priv.toString('base64'),
			presharedKey: hmac('wg-psk', machine.id).toString('base64'),
			addresses: `10.128.${Math.floor(i / 254)}.${(i % 254) + 1}/32`,
			countries: config().airvpn.countries,
			port: n
		};
		record('airvpn', 'mock', 'generator', { device: cfg.device, protocol: 'wireguard', machine: machine.label }, cfg);
		return cfg;
	}
}

/** Reads the three values Neo needs from a WireGuard .conf file. */
export function parseWireguard(conf: string): Pick<VpnConfig, 'privateKey' | 'presharedKey' | 'addresses'> | null {
	const field = (k: string) => new RegExp(`^\\s*${k}\\s*=\\s*(.+?)\\s*$`, 'mi').exec(conf)?.[1];
	const privateKey = field('PrivateKey');
	const presharedKey = field('PresharedKey');
	// Neo's VPN container is IPv4 only, so an IPv6 address in the list is dropped.
	const addresses = field('Address')?.split(',').map((s) => s.trim()).find((a) => /^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(a));
	const isKey = (k?: string): k is string => !!k && /^[A-Za-z0-9+/]{43}=$/.test(k);
	if (!isKey(privateKey) || !isKey(presharedKey) || !addresses) return null;
	return { privateKey, presharedKey, addresses: addresses.includes('/') ? addresses : `${addresses}/32` };
}

/**
 * AirVPN has an API for the config generator, but none to buy an account, add a
 * device or reserve a port. A person does those three on airvpn.org and enters
 * the device names and ports once per member. Device n belongs to port n.
 */
export class AirVpnProvider implements VpnProvider {
	mode = 'live' as const;
	async createAccount(m: { slug: string }): Promise<VpnAccount> {
		throw new NeedsAdmin(`Buy one AirVPN account for ${m.slug}. On airvpn.org add up to ${VPN_DEVICES} devices and forward one port to each. Then enter the login, the API key, the device names and the ports on the member's page.`);
	}
	async createConfig(acc: VpnAccount, machine: { label: string }, slot: number): Promise<VpnConfig> {
		const device = acc.devices[slot];
		const port = acc.ports[slot];
		if (!device || !port) throw new NeedsAdmin(`"${machine.label}" needs one more device and forwarded port on the AirVPN account. Add both on airvpn.org, then on the member's page.`);
		const { generatorUrl, protocol, servers, countries } = config().airvpn;
		// POST keeps the API key out of access logs.
		const r = await fetch(generatorUrl, {
			method: 'POST', signal: AbortSignal.timeout(20000),
			body: new URLSearchParams({ key: acc.apiKey, protocols: protocol, servers, device, system: 'linux', download: 'text', iplayer_exit: 'ipv4' })
		});
		const text = await r.text();
		const parsed = parseWireguard(text);
		record('airvpn', 'live', 'generator', { device, protocol, servers }, parsed ? { ok: true } : `HTTP ${r.status}: no WireGuard config in the answer`);
		if (!parsed) throw new NeedsAdmin(`AirVPN's generator returned no WireGuard config for device "${device}" (HTTP ${r.status}). Download the .conf file on airvpn.org and paste it on the member's page.`);
		return { ...parsed, device, port, countries };
	}
}
