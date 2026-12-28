import { all, run } from '../db.ts';
import { now } from '../time.ts';
import type { ProviderMode } from './types.ts';

const HIDE = /(token|password|private|preshared|secret|api_?key|authorization)/i;
const mask = (v: unknown): unknown =>
	Array.isArray(v) ? v.map(mask)
	: v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, HIDE.test(k) && x ? '••••' : mask(x)]))
	: v;

/** What was asked of a provider, and what came back. In the sandbox this is the only thing that happens. */
export function record(provider: string, mode: ProviderMode, action: string, request: unknown, response: unknown) {
	// Sandbox values are fake, so they stay readable for inspection.
	const show = mode === 'mock' ? (v: unknown) => v : mask;
	const text = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(show(v), null, 2)).slice(0, 8000);
	run('INSERT INTO provider_log (provider, mode, action, request, response, created_at) VALUES (?,?,?,?,?,?)', provider, mode, action, text(request), text(response), now());
}
export const providerLog = (limit = 100) => all('SELECT * FROM provider_log ORDER BY id DESC LIMIT ?', limit);
