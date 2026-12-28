import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface EdgeServer { id: string; host: string; ipv4?: string; ipv6?: string; port: number }
export interface LlmModel { alias: string; upstream: string; label: string; inUsdPerM: number; outUsdPerM: number }

export interface Config {
	mode: 'prod' | 'dev';
	siteUrl: string;
	trustedOrigins: string[];
	dbPath: string;
	dataDir: string;
	sessionSecret: string;
	adminAuth: boolean;
	stripe: { secretKey: string; publishableKey: string; webhookSecret: string; refusedLiveKey: boolean };
	smtp: { host: string; port: number; user: string; password: string; from: string };
	llm: { upstreamUrl: string; apiKey: string; defaultModel: string; monthlyBudgetRappen: number; usdChf: number; models: LlmModel[] };
	hosttech: { soapUrl: string; dnsUrl: string; dnsToken: string; user: string; password: string; soapOperations: Record<string, string> };
	airvpn: { generatorUrl: string; protocol: string; servers: string; countries: string };
	rsyncnet: { host: string };
	backupStore: { url: string };
	migadu: { user: string; apiKey: string };
	rustical: { url: string; username: string; password: string; personalCalendar: string; jobsCalendar: string };
	edges: EdgeServer[];
	edgeWebhook: { url: string; token: string };
	reporter: { endpoint: string; token: string };
	verein: { name: string; address: string; email: string };
}

const DEFAULT_EDGES = '[{"id":"neohq","host":"151.241.217.226","ipv4":"151.241.217.226","port":2223}]';
// Prices per million tokens from openrouter.ai/api/v1/models, December 2026.
// Only used to reserve budget and when OpenRouter reports no cost.
const DEFAULT_MODELS: LlmModel[] = [
	{ alias: 'heimcloud-smart', upstream: 'anthropic/claude-sonnet-5.6', label: 'Claude Sonnet 5.6 (Anthropic)', inUsdPerM: 2, outUsdPerM: 10 },
	{ alias: 'heimcloud-fast', upstream: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5 (Anthropic)', inUsdPerM: 0.1, outUsdPerM: 0.5 },
	{ alias: 'heimcloud-coder', upstream: 'openai/gpt-5.3-codex', label: 'GPT-5.3 Codex (OpenAI)', inUsdPerM: 1.75, outUsdPerM: 14 }
];

function parseList<T>(name: string, raw: string, ok: (v: any) => boolean): T[] {
	let v: unknown;
	try {
		v = JSON.parse(raw);
	} catch {
		throw new Error(`${name} is not valid JSON`);
	}
	if (!Array.isArray(v) || !v.every(ok)) throw new Error(`${name} must be a JSON list of complete entries`);
	return v as T[];
}

function sessionSecret(mode: string, dataDir: string, value: string): string {
	if (value.length >= 32) return value;
	if (mode === 'prod') throw new Error('SESSION_SECRET must be set to at least 32 characters');
	const file = join(dataDir, 'dev-session.secret');
	if (!existsSync(file)) {
		mkdirSync(dataDir, { recursive: true });
		writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
	}
	return readFileSync(file, 'utf8').trim();
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
	const e = (k: string, d = '') => env[k]?.trim() || d;
	const mode = e('PLATFORM_MODE', 'prod');
	if (mode !== 'prod' && mode !== 'dev') throw new Error('PLATFORM_MODE must be "prod" or "dev"');
	const dbPath = e('PLATFORM_DB_PATH', '/data/platform.sqlite');
	const dataDir = dbPath === ':memory:' ? e('PLATFORM_DATA_DIR', '/tmp/heimcloud-platform') : dirname(dbPath);
	const siteUrl = e('SITE_URL', 'https://heimcloud.site').replace(/\/+$/, '');
	const budget = Number(e('LLM_MONTHLY_BUDGET_CHF', '3.80'));
	const usdChf = Number(e('LLM_USD_CHF', '0.90'));
	if (!(budget > 0) || !(usdChf > 0)) throw new Error('LLM_MONTHLY_BUDGET_CHF and LLM_USD_CHF must be positive numbers');
	// A sandbox must never charge a real card, whatever the operator pasted.
	const key = e('STRIPE_SECRET_KEY');
	const refusedLiveKey = mode === 'dev' && key !== '' && !/^(sk|rk)_test_/.test(key);
	return {
		mode,
		siteUrl,
		trustedOrigins: [siteUrl, ...e('TRUSTED_ORIGINS').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)],
		dbPath,
		dataDir,
		sessionSecret: sessionSecret(mode, dataDir, e('SESSION_SECRET')),
		adminAuth: e('ADMIN_AUTH', 'true') !== 'false',
		stripe: {
			secretKey: refusedLiveKey ? '' : key,
			publishableKey: e('STRIPE_PUBLISHABLE_KEY'),
			webhookSecret: e('STRIPE_WEBHOOK_SECRET'),
			refusedLiveKey
		},
		smtp: { host: e('SMTP_HOST'), port: Number(e('SMTP_PORT', '587')), user: e('SMTP_USER'), password: e('SMTP_PASSWORD'), from: e('SMTP_FROM', 'Heimcloud <hallo@heimcloud.site>') },
		llm: {
			upstreamUrl: e('LLM_UPSTREAM_URL', 'https://openrouter.ai/api/v1').replace(/\/+$/, ''),
			apiKey: e('LLM_UPSTREAM_API_KEY'),
			defaultModel: e('LLM_DEFAULT_MODEL', 'heimcloud-smart'),
			monthlyBudgetRappen: Math.round(budget * 100),
			usdChf,
			models: env.LLM_MODELS_JSON?.trim()
				? parseList<LlmModel>('LLM_MODELS_JSON', env.LLM_MODELS_JSON, (m) => !!m?.alias && !!m?.upstream && m.inUsdPerM >= 0 && m.outUsdPerM >= 0)
				: DEFAULT_MODELS
		},
		hosttech: {
			soapUrl: e('HOSTTECH_API_URL', 'https://ns1.hosttech.eu/public/api?wsdl'),
			dnsUrl: e('HOSTTECH_DNS_URL', 'https://api.ns1.hosttech.eu/api/user/v1').replace(/\/+$/, ''),
			dnsToken: e('HOSTTECH_DNS_API_TOKEN'),
			user: e('HOSTTECH_RESELLER_USER'),
			password: e('HOSTTECH_RESELLER_PASSWORD'),
			soapOperations: { check: 'checkDomain', register: 'registerDomain', renew: 'renewDomain', ...JSON.parse(e('HOSTTECH_SOAP_OPERATIONS', '{}')) }
		},
		airvpn: {
			generatorUrl: e('AIRVPN_GENERATOR_URL', 'https://airvpn.org/api/generator/'),
			protocol: e('AIRVPN_PROTOCOL', 'wireguard_3_udp_1637'),
			servers: e('AIRVPN_SERVERS', 'switzerland'),
			countries: e('AIRVPN_COUNTRIES', 'Switzerland')
		},
		rsyncnet: { host: e('RSYNCNET_HOST') },
		backupStore: { url: e('BACKUP_STORE_URL') },
		migadu: { user: e('MIGADU_USER'), apiKey: e('MIGADU_API_KEY') },
		rustical: {
			url: e('RUSTICAL_URL').replace(/\/+$/, ''),
			username: e('RUSTICAL_USERNAME'),
			password: e('RUSTICAL_PASSWORD'),
			personalCalendar: e('RUSTICAL_PERSONAL_CALENDAR', 'personal'),
			jobsCalendar: e('RUSTICAL_JOBS_CALENDAR', 'heimcloud')
		},
		edges: parseList<EdgeServer>('EDGE_SERVERS_JSON', e('EDGE_SERVERS_JSON', DEFAULT_EDGES), (s) => /^[a-z0-9][a-z0-9-]*$/.test(s?.id ?? '') && !!s.host && Number.isInteger(s.port)),
		edgeWebhook: { url: e('EDGE_WEBHOOK_URL'), token: e('EDGE_WEBHOOK_TOKEN') },
		reporter: { endpoint: e('REPORTER_ENDPOINT', 'https://ops.heimcloud.site/api/incidents'), token: e('REPORTER_TOKEN') },
		verein: { name: e('VEREIN_NAME', 'Heimcloud Verein'), address: e('VEREIN_ADDRESS').replace(/\\n/g, '\n'), email: e('VEREIN_EMAIL', 'hallo@heimcloud.site') }
	};
}

let current: Config | null = null;
export const config = (): Config => (current ??= loadConfig());
/** Tests only. */
export const setConfig = (c: Config | null) => void (current = c);
export const isDev = () => config().mode === 'dev';
