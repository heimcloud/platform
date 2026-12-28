export type ProviderMode = 'live' | 'mock';

/**
 * A step a person has to finish. The job stops, keeps the text, and shows it
 * under Admin > Jobs. Used whenever a provider has no key or no public API.
 */
export class NeedsAdmin extends Error {
	override name = 'NeedsAdmin';
}

export interface DnsRecord { type: 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT'; name: string; value: string; priority?: number; ttl?: number }
export interface Availability { domain: string; status: 'free' | 'taken' | 'unknown'; source: string }

export interface Registrar {
	mode: ProviderMode;
	check(domains: string[]): Promise<Availability[]>;
	register(domain: string): Promise<{ expiresAt: string }>;
	renew(domain: string, expiresAt: string): Promise<{ expiresAt: string }>;
	/** Makes the zone hold exactly these Heimcloud records. Records people added themselves stay. */
	applyDns(domain: string, records: DnsRecord[]): Promise<void>;
}

export interface VpnAccount { username: string; password: string; apiKey: string; devices: string[]; ports: number[]; expiresAt: string | null }
export interface VpnConfig { device: string; privateKey: string; presharedKey: string; addresses: string; countries: string; port: number }
export interface VpnProvider {
	mode: ProviderMode;
	/** A dedicated account for one member. Live: always a purchase by a person. */
	createAccount(member: { id: string; slug: string }): Promise<VpnAccount>;
	createConfig(account: VpnAccount, machine: { id: string; label: string }, slot: number): Promise<VpnConfig>;
}

export interface EdgeProvider {
	mode: ProviderMode;
	apply(tunnel: { name: string; token: string; domains: string[] }): Promise<void>;
	remove(tunnel: { name: string }): Promise<void>;
}

export interface BackupAccount { target: 'ssh' | 'store'; host: string; username: string; extraOptions: string }
export interface BackupProvider {
	mode: ProviderMode;
	provision(member: { id: string; slug: string }, quotaGb: number, keys: { machine: string; key: string }[]): Promise<BackupAccount>;
	remove(member: { id: string; slug: string }): Promise<void>;
}

export interface Mailbox { address: string; password: string; imapHost: string; imapPort: number; smtpHost: string; smtpPort: number; dns: DnsRecord[] }
export interface MailProvider {
	mode: ProviderMode;
	createMailbox(domain: string, localPart: string, name: string): Promise<Mailbox>;
}

export interface Busy { start: Date; end: Date }
export interface CalendarProvider {
	mode: ProviderMode;
	busy(from: Date, to: Date): Promise<Busy[]>;
	put(event: { uid: string; title: string; description: string; start: Date; end: Date }): Promise<void>;
	test(): Promise<string>;
}
