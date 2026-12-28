import { config, isDev } from '../config.ts';
import { BackupStoreProvider, MockBackupProvider, RsyncNetProvider } from './backup.ts';
import { MockCalendar, RustiCalProvider } from './calendar.ts';
import { HosttechRegistrar, MockRegistrar } from './domain.ts';
import { EdgeSyncProvider, MockEdgeProvider } from './edge.ts';
import { ManualMailProvider, MigaduProvider, MockMailProvider } from './mailhost.ts';
import type { BackupProvider, CalendarProvider, EdgeProvider, MailProvider, Registrar, VpnProvider } from './types.ts';
import { AirVpnProvider, MockAirVpnProvider } from './vpn.ts';

// In the sandbox every provider is a mock, also when a real key is configured.
export const registrar = (): Registrar => (isDev() ? new MockRegistrar() : new HosttechRegistrar());
export const vpn = (): VpnProvider => (isDev() ? new MockAirVpnProvider() : new AirVpnProvider());
export const edge = (): EdgeProvider => (isDev() ? new MockEdgeProvider() : new EdgeSyncProvider());
export const backup = (): BackupProvider => (isDev() ? new MockBackupProvider() : config().backupStore.url ? new BackupStoreProvider() : new RsyncNetProvider());
export const mailhost = (): MailProvider => (isDev() ? new MockMailProvider() : config().migadu.apiKey ? new MigaduProvider() : new ManualMailProvider());
export const calendar = (): CalendarProvider => (isDev() || !config().rustical.url ? new MockCalendar() : new RustiCalProvider());

export interface ProviderStatus { name: string; state: 'live' | 'mock' | 'manual' | 'missing'; note: string }
export function providerStatus(): ProviderStatus[] {
	const c = config();
	if (isDev()) return ['Hosttech (domains, DNS)', 'AirVPN', 'Streamproxy edges', 'rsync.net', 'Mail hosting', 'RustiCal', 'OpenRouter'].map((name) => ({ name, state: 'mock' as const, note: 'Sandbox. Nothing is bought.' }));
	return [
		{ name: 'Stripe', state: c.stripe.secretKey ? 'live' : 'missing', note: c.stripe.secretKey ? (c.stripe.secretKey.includes('_test_') ? 'A test key is set. Real cards will be refused.' : 'Checkout is open.') : 'Checkout is closed until a secret key is set.' },
		{ name: 'Stripe webhook', state: c.stripe.webhookSecret ? 'live' : 'missing', note: c.stripe.webhookSecret ? 'Signatures are checked.' : 'Paid orders are not processed without the signing secret.' },
		{ name: 'Hosttech DNS', state: c.hosttech.dnsToken ? 'live' : 'missing', note: c.hosttech.dnsToken ? 'Records are written automatically.' : 'DNS records become admin tasks.' },
		{ name: 'Hosttech reseller', state: c.hosttech.user && c.hosttech.password ? 'live' : 'missing', note: c.hosttech.user ? 'Used when its WSDL offers the operation. Check the first registration by hand.' : 'Domain orders become admin tasks.' },
		{ name: 'AirVPN', state: 'manual', note: 'You buy each account, device and port by hand. WireGuard configs are generated automatically. AirVPN allows resale only with its written permission (terms 4.3): get it before you sell.' },
		{ name: 'Streamproxy edges', state: c.edgeWebhook.url ? 'live' : 'manual', note: c.edgeWebhook.url ? `${c.edges.length} edge server(s) through the webhook.` : `${c.edges.length} edge server(s). New tunnels become admin tasks.` },
		{ name: c.backupStore.url ? 'Neo backup store' : 'rsync.net', state: 'manual', note: 'New accounts become admin tasks.' },
		{ name: 'Mail hosting', state: c.migadu.apiKey ? 'live' : 'manual', note: c.migadu.apiKey ? 'Migadu API.' : 'New mailboxes become admin tasks.' },
		{ name: 'RustiCal', state: c.rustical.url ? 'live' : 'missing', note: c.rustical.url ? 'Jobs are booked in your calendar.' : 'Jobs are only kept in this app.' },
		{ name: 'OpenRouter', state: c.llm.apiKey ? 'live' : 'missing', note: c.llm.apiKey ? 'LLM tokens work.' : 'Members get an error until an API key is set.' },
		{ name: 'Email (SMTP)', state: c.smtp.host ? 'live' : 'missing', note: c.smtp.host ? c.smtp.host : 'Nobody can sign in without email.' },
		{ name: 'Verein postal address', state: c.verein.address ? 'live' : 'missing', note: c.verein.address ? 'Printed on packing slips.' : 'Packing slips and the imprint have no address yet.' }
	];
}
