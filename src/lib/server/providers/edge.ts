import { config } from '../config.ts';
import { record } from './log.ts';
import { NeedsAdmin, type EdgeProvider } from './types.ts';

type Tunnel = { name: string; token: string; domains: string[] };
/** The exact lines for services.streamproxy on every edge server. */
export function edgeSnippet(t: Tunnel, showToken = false): string {
	const [url, ...more] = t.domains;
	return [
		`[services.streamproxy.entries.${t.name}]`,
		`url = "${url}"`,
		'wildcard = true',
		'includeTopLevel = true',
		...(more.length ? [`customDomains = [${more.flatMap((d) => [`"${d}"`]).join(', ')}]`] : []),
		`token = "${showToken ? t.token : '<shown on the member page>'}"`
	].join('\n');
}

export class MockEdgeProvider implements EdgeProvider {
	mode = 'mock' as const;
	async apply(t: Tunnel) {
		for (const e of config().edges) record('streamproxy', 'mock', `apply on ${e.id}`, { edge: e.host, tunnel: t.name, domains: t.domains }, edgeSnippet(t, true));
	}
	async remove(t: { name: string }) {
		record('streamproxy', 'mock', 'remove', t, { ok: true });
	}
}

export class EdgeSyncProvider implements EdgeProvider {
	mode = 'live' as const;
	private async push(action: 'apply' | 'remove', t: { name: string; token?: string; domains?: string[] }) {
		const { url, token } = config().edgeWebhook;
		if (!url) {
			const names = config().edges.map((e) => e.id).join(', ');
			throw new NeedsAdmin(action === 'apply'
				? `Add this tunnel on every edge server (${names}), activate, then mark this as done:\n\n${edgeSnippet(t as Tunnel)}`
				: `Remove services.streamproxy.entries.${t.name} from every edge server (${names}), then mark this as done.`);
		}
		const r = await fetch(url, {
			method: 'POST', signal: AbortSignal.timeout(20000),
			headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
			body: JSON.stringify({ action, edges: config().edges.map((e) => e.id), tunnel: t })
		});
		record('streamproxy', 'live', action, { tunnel: t.name, domains: t.domains }, { status: r.status });
		if (!r.ok) throw new Error(`Edge webhook answered HTTP ${r.status}`);
	}
	apply = (t: Tunnel) => this.push('apply', t);
	remove = (t: { name: string }) => this.push('remove', t);
}
