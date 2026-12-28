import { config } from '../config.ts';
import { hmac, token } from '../crypto.ts';
import { record } from './log.ts';
import { NeedsAdmin, type DnsRecord, type Mailbox, type MailProvider } from './types.ts';

export class MockMailProvider implements MailProvider {
	mode = 'mock' as const;
	async createMailbox(domain: string, localPart: string): Promise<Mailbox> {
		const box: Mailbox = {
			address: `${localPart}@${domain}`,
			password: `sandbox-${hmac('mail', domain).toString('base64url').slice(0, 16)}`,
			imapHost: 'imap.sandbox.invalid', imapPort: 993, smtpHost: 'smtp.sandbox.invalid', smtpPort: 465,
			dns: [
				{ type: 'MX', name: '@', value: 'mx1.sandbox.invalid', priority: 10 },
				{ type: 'MX', name: '@', value: 'mx2.sandbox.invalid', priority: 20 },
				{ type: 'TXT', name: '@', value: 'v=spf1 include:spf.sandbox.invalid -all' },
				{ type: 'CNAME', name: 'key1._domainkey', value: `key1.${domain}._domainkey.sandbox.invalid` },
				{ type: 'TXT', name: '_dmarc', value: 'v=DMARC1; p=quarantine;' }
			]
		};
		record('mail', 'mock', 'createMailbox', { domain, localPart }, box);
		return box;
	}
}

/** Migadu admin API v1 (migadu.com/api). */
export class MigaduProvider implements MailProvider {
	mode = 'live' as const;
	private async api(method: string, path: string, body?: unknown): Promise<any> {
		const { user, apiKey } = config().migadu;
		const r = await fetch(`https://api.migadu.com/v1${path}`, {
			method, signal: AbortSignal.timeout(20000), body: body ? JSON.stringify(body) : undefined,
			headers: { authorization: `Basic ${Buffer.from(`${user}:${apiKey}`).toString('base64')}`, 'content-type': 'application/json' }
		});
		record('migadu', 'live', `${method} ${path}`, body ?? {}, { status: r.status });
		if (r.status === 404 && method === 'GET') return null;
		const text = await r.text();
		if (!r.ok) throw new Error(`Migadu ${method} ${path}: HTTP ${r.status} ${text.slice(0, 300)}`);
		return JSON.parse(text);
	}
	async createMailbox(domain: string, localPart: string, name: string): Promise<Mailbox> {
		if (!(await this.api('GET', `/domains/${domain}`)))
			await this.api('POST', '/domains', { name: domain, hosted_dns: false, create_default_addresses: false });
		const password = token('', 18);
		const existing = await this.api('GET', `/domains/${domain}/mailboxes/${localPart}`);
		if (existing) await this.api('PUT', `/domains/${domain}/mailboxes/${localPart}`, { password });
		else await this.api('POST', `/domains/${domain}/mailboxes`, { local_part: localPart, name: name || localPart, password });
		const r = await this.api('GET', `/domains/${domain}/records`);
		return { address: `${localPart}@${domain}`, password, imapHost: 'imap.migadu.com', imapPort: 993, smtpHost: 'smtp.migadu.com', smtpPort: 465, dns: migaduRecords(r) };
	}
}
export function migaduRecords(r: any): DnsRecord[] {
	const all = [...(r.mx_records ?? []), r.spf, ...[r.dkim ?? []].flat(), r.dmarc, r.dns_verification].filter((x) => x?.type && x?.value);
	return all.map((x) => {
		const name = String(x.name ?? '@').replace(/\.$/, '');
		const short = name === r.domain_name || name === '' ? '@' : name.endsWith(`.${r.domain_name}`) ? name.slice(0, -r.domain_name.length - 1) : name;
		return { type: x.type, name: short, value: String(x.value).replace(/\.$/, ''), ...(x.type === 'MX' ? { priority: Number(x.priority) || 10 } : {}) } as DnsRecord;
	});
}

/** No mail provider with an API is set: a person opens the mailbox. */
export class ManualMailProvider implements MailProvider {
	mode = 'live' as const;
	async createMailbox(domain: string, localPart: string): Promise<Mailbox> {
		throw new NeedsAdmin(`Open the mailbox ${localPart}@${domain} at Hosttech, then enter its password, servers and DNS records here. Hosttech publishes no API for mailboxes. Set a Migadu key to automate this.`);
	}
}
