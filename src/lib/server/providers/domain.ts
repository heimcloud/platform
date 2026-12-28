import { tldOf } from '#lib/catalog.ts';
import { config } from '../config.ts';
import { sha256 } from '../crypto.ts';
import { get } from '../db.ts';
import { addMonths, now } from '../time.ts';
import { record } from './log.ts';
import { NeedsAdmin, type Availability, type DnsRecord, type Registrar } from './types.ts';

const TIMEOUT = () => AbortSignal.timeout(12000);

// ── Sandbox ──────────────────────────────────────────────────────────────────

const ALWAYS_TAKEN = new Set(['google', 'apple', 'heimcloud', 'admin', 'test', 'example', 'post', 'sbb', 'migros']);
export class MockRegistrar implements Registrar {
	mode = 'mock' as const;
	async check(domains: string[]): Promise<Availability[]> {
		return domains.map((domain) => {
			const name = domain.split('.')[0];
			const ours = get('SELECT 1 FROM domains WHERE name = ?', domain);
			// Same name, same answer, on every run: about one in four is taken.
			const taken = !!ours || ALWAYS_TAKEN.has(name) || parseInt(sha256(domain).slice(0, 4), 16) % 4 === 0;
			return { domain, status: taken ? 'taken' : 'free', source: 'sandbox' } as const;
		});
	}
	async register(domain: string) {
		const expiresAt = addMonths(now(), 12);
		record('hosttech', 'mock', 'registerDomain', { domain, years: 1 }, { ok: true, expiresAt, note: 'Simulated. Nothing was registered.' });
		return { expiresAt };
	}
	async renew(domain: string, from: string) {
		const expiresAt = addMonths(from, 12);
		record('hosttech', 'mock', 'renewDomain', { domain, years: 1 }, { ok: true, expiresAt });
		return { expiresAt };
	}
	async applyDns(domain: string, records: DnsRecord[]) {
		record('hosttech-dns', 'mock', 'applyDns', { zone: domain, records }, { ok: true, written: records.length });
	}
}

// ── Live ─────────────────────────────────────────────────────────────────────

let bootstrap: { at: number; services: [string[], string[]][] } | null = null;
/** RDAP is the public registry lookup (RFC 9083). 404 means nobody holds the name. */
async function rdapCheck(domain: string): Promise<Availability> {
	const unknown: Availability = { domain, status: 'unknown', source: 'rdap' };
	try {
		if (!bootstrap || Date.now() - bootstrap.at > 864e5) {
			const r = await fetch('https://data.iana.org/rdap/dns.json', { signal: TIMEOUT() });
			if (!r.ok) return unknown;
			bootstrap = { at: Date.now(), services: ((await r.json()) as any).services };
		}
		const base = bootstrap.services.find(([tlds]) => tlds.includes(tldOf(domain)))?.[1].find((u) => u.startsWith('https://'));
		if (!base) return unknown;
		const r = await fetch(`${base.replace(/\/$/, '')}/domain/${domain}`, { signal: TIMEOUT(), headers: { accept: 'application/rdap+json' } });
		return { domain, status: r.status === 404 ? 'free' : r.ok ? 'taken' : 'unknown', source: 'rdap' };
	} catch {
		return unknown;
	}
}

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/**
 * Hosttech's reseller SOAP interface. Its WSDL is only readable with a reseller
 * contract, so operation and parameter names are not known here. The client reads
 * the WSDL at run time and calls an operation only when the WSDL declares it and
 * every parameter is one we can fill. Otherwise a person registers the domain.
 */
export class HosttechSoap {
	private wsdl: { endpoint: string; ns: string; ops: Map<string, string[]> } | null = null;
	private async load() {
		if (this.wsdl) return this.wsdl;
		const { soapUrl } = config().hosttech;
		const r = await fetch(soapUrl, { signal: TIMEOUT() });
		if (!r.ok) throw new NeedsAdmin(`Hosttech did not return its WSDL (HTTP ${r.status}). Check the API address and that this server's IP is allowed.`);
		return (this.wsdl = parseWsdl(await r.text(), soapUrl));
	}
	async call(kind: 'register' | 'renew', values: { domain: string; years: number }): Promise<string> {
		const { user, password, soapOperations } = config().hosttech;
		if (!user || !password) throw new NeedsAdmin('No Hosttech reseller login is set.');
		const { endpoint, ns, ops } = await this.load();
		const op = soapOperations[kind];
		const params = ops.get(op);
		if (!params) throw new NeedsAdmin(`Hosttech's WSDL has no operation "${op}". Set HOSTTECH_SOAP_OPERATIONS to the names from your reseller documentation.`);
		const known: [RegExp, string][] = [[/^(domain(name)?|name|fqdn)$/i, values.domain], [/^(years?|period|duration|runtime)$/i, String(values.years)]];
		const body = params.map((p) => {
			const v = known.find(([re]) => re.test(p))?.[1];
			if (v === undefined) throw new NeedsAdmin(`Hosttech's "${op}" also asks for "${p}", which this platform does not know.`);
			return `<${p}>${esc(v)}</${p}>`;
		}).join('');
		const envelope = `<?xml version="1.0" encoding="UTF-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:t="${esc(ns)}"><soap:Header><a:authenticate xmlns:a="auth"><UserName>${esc(user)}</UserName><Password>${esc(password)}</Password></a:authenticate></soap:Header><soap:Body><t:${op}>${body}</t:${op}></soap:Body></soap:Envelope>`;
		const r = await fetch(endpoint, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'content-type': 'text/xml; charset=utf-8', soapaction: `"${ns}#${op}"` }, body: envelope });
		const text = await r.text();
		record('hosttech', 'live', op, values, `HTTP ${r.status}\n${text}`);
		const fault = /<faultstring[^>]*>([\s\S]*?)<\/faultstring>/.exec(text);
		if (fault || !r.ok) throw new NeedsAdmin(`Hosttech refused "${op}": ${fault ? decode(fault[1]) : `HTTP ${r.status}`}`);
		return text;
	}
}
export function parseWsdl(xml: string, fallback: string) {
	const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
	const messages = new Map<string, string[]>();
	for (const m of xml.matchAll(/<(?:\w+:)?message\b[^>]*name="([^"]+)"[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?message>)/g))
		messages.set(m[1], [...(m[2] ?? '').matchAll(/<(?:\w+:)?part\b[^>]*>/g)].map((p) => attr(p[0], 'name')!).filter(Boolean));
	const port = /<(?:\w+:)?portType\b[\s\S]*?<\/(?:\w+:)?portType>/.exec(xml)?.[0] ?? '';
	const ops = new Map<string, string[]>();
	for (const o of port.matchAll(/<(?:\w+:)?operation\b[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/(?:\w+:)?operation>/g)) {
		const input = /<(?:\w+:)?input\b[^>]*message="(?:\w+:)?([^"]+)"/.exec(o[2])?.[1];
		ops.set(o[1], messages.get(input ?? '') ?? []);
	}
	return {
		endpoint: decode(/<(?:\w+:)?address\b[^>]*location="([^"]+)"/.exec(xml)?.[1] ?? fallback.replace(/\?wsdl$/i, '')),
		ns: /targetNamespace="([^"]+)"/.exec(xml)?.[1] ?? '',
		ops
	};
}

const OURS = 'heimcloud';
export function toHosttech(r: DnsRecord) {
	const base = { type: r.type, ttl: r.ttl ?? 3600, comment: OURS };
	const name = r.name === '@' ? '' : r.name;
	switch (r.type) {
		case 'A': return { ...base, name, ipv4: r.value };
		case 'AAAA': return { ...base, name, ipv6: r.value };
		case 'CNAME': return { ...base, name, cname: r.value.replace(/\.$/, '') };
		case 'MX': return { ...base, ownername: name, name: r.value.replace(/\.$/, ''), pref: r.priority ?? 10 };
		case 'TXT': return { ...base, name, text: r.value };
	}
}
const signature = (r: Record<string, unknown>) =>
	['type', 'name', 'ownername', 'ipv4', 'ipv6', 'cname', 'pref', 'text'].map((k) => String(r[k] ?? '').toLowerCase()).join('|');

export class HosttechRegistrar implements Registrar {
	mode = 'live' as const;
	private soap = new HosttechSoap();
	check(domains: string[]) {
		return Promise.all(domains.map(rdapCheck));
	}
	async register(domain: string) {
		const [before] = await rdapCheck(domain).then((a) => [a.status]);
		// A repeated run after a timeout must not order the same name again.
		if (before === 'taken') throw new NeedsAdmin(`${domain} is already registered. If it is in our Hosttech account, enter the expiry date and mark this as done. If not, refund the order.`);
		await this.soap.call('register', { domain, years: 1 });
		if ((await rdapCheck(domain)).status !== 'taken') throw new NeedsAdmin(`Hosttech accepted the order for ${domain}, but the registry does not show it yet. Check the Hosttech account, then mark this as done.`);
		return { expiresAt: addMonths(now(), 12) };
	}
	async renew(domain: string, _expiresAt: string): Promise<{ expiresAt: string }> {
		await this.soap.call('renew', { domain, years: 1 });
		throw new NeedsAdmin(`Hosttech accepted the renewal of ${domain}. Check the new expiry date in the Hosttech account and enter it here.`);
	}

	private async dns(method: string, path: string, body?: unknown): Promise<any> {
		const { dnsUrl, dnsToken } = config().hosttech;
		if (!dnsToken) throw new NeedsAdmin('No Hosttech DNS token is set, so DNS records cannot be written.');
		const r = await fetch(`${dnsUrl}${path}`, {
			method, signal: TIMEOUT(), body: body === undefined ? undefined : JSON.stringify(body),
			headers: { authorization: `Bearer ${dnsToken}`, accept: 'application/json', 'content-type': 'application/json' }
		});
		if (r.status === 404 && method === 'GET') return null;
		const text = await r.text();
		if (!r.ok) throw new Error(`Hosttech DNS ${method} ${path}: HTTP ${r.status} ${text.slice(0, 300)}`);
		return text ? JSON.parse(text).data : null;
	}
	async applyDns(domain: string, records: DnsRecord[]) {
		if (!(await this.dns('GET', `/zones/${domain}`)))
			await this.dns('POST', '/zones', { name: domain, email: config().verein.email, ttl: 10800, nameserver: 'ns1.hosttech.ch', dnssec: false });
		const have: any[] = (await this.dns('GET', `/zones/${domain}/records`)) ?? [];
		const want = records.map(toHosttech);
		const wanted = new Set(want.map(signature));
		const present = new Set(have.map(signature));
		// Add first, then remove, so the name always resolves.
		for (const r of want) if (!present.has(signature(r))) await this.dns('POST', `/zones/${domain}/records`, r);
		for (const r of have) if (r.comment === OURS && !wanted.has(signature(r))) await this.dns('DELETE', `/zones/${domain}/records/${r.id}`);
		record('hosttech-dns', 'live', 'applyDns', { zone: domain, records }, { ok: true });
	}
}
