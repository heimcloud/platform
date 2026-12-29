import { LLM_BUDGET } from '#lib/catalog.ts';
import { chf } from '#lib/money.ts';
import { config, isDev, type LlmModel } from './config.ts';
import { sha256 } from './crypto.ts';
import { get, run } from './db.ts';
import { llmCall, logger } from './log.ts';
import { entitled } from './members.ts';
import { currentMonth, now, today } from './time.ts';
import { book } from './ledger.ts';

const log = logger('llm');
const MICRO = 10000; // micro-CHF per Rappen

/**
 * A member pays CHF 5.00 and may use models worth LLM_MONTHLY_BUDGET_CHF at
 * OpenRouter prices: by default the full CHF 5.00, so the markup is 1. With
 * another budget, usage is still shown in the CHF 5.00 scale: upstream cost × markup.
 */
export const markup = () => LLM_BUDGET / config().llm.monthlyBudgetRappen;

export interface Budget { month: string; spentMicro: number; limitMicro: number; topup: number; requests: number }
export function budgetOf(memberId: string): Budget {
	const month = currentMonth();
	const u = get<{ s: number; n: number }>('SELECT COALESCE(SUM(billed_micro),0) AS s, COUNT(*) AS n FROM llm_usage WHERE member_id = ? AND month = ?', memberId, month)!;
	const topup = get<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM llm_topups WHERE member_id = ? AND month = ?', memberId, month)!.s;
	return { month, spentMicro: u.s, limitMicro: (LLM_BUDGET + topup) * MICRO, topup, requests: u.n };
}

// Budget set aside for calls that are still running, so parallel calls cannot
// all pass the check on the same last Rappen.
const reserved = new Map<string, number>();
const reserve = (id: string, n: number) => {
	const v = (reserved.get(id) ?? 0) + n;
	if (v > 0) reserved.set(id, v);
	else reserved.delete(id);
};

const fail = (status: number, message: string, type: string, extra: object = {}) =>
	Response.json({ error: { message, type, code: type, ...extra } }, { status });

export function authenticate(request: Request): { member: string } | Response {
	const key = /^Bearer\s+(hc_llm_\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
	const row = key && get<{ member_id: string }>('SELECT member_id FROM llm_keys WHERE key_hash = ?', sha256(key));
	if (!row) return fail(401, 'This Heimcloud LLM key is not valid.', 'invalid_api_key');
	if (!entitled(row.member_id, 'llm')) return fail(403, 'The AI credit service is not active.', 'subscription_required');
	return { member: row.member_id };
}
export const models = () => ({
	object: 'list',
	data: config().llm.models.map((m) => ({ id: m.alias, object: 'model', created: 0, owned_by: 'openrouter', description: m.label }))
});

const estimateTokens = (v: unknown) => Math.ceil(Buffer.byteLength(typeof v === 'string' ? v : JSON.stringify(v ?? '')) / 3.5);
const billedMicro = (m: LlmModel, input: number, output: number) => ((input * m.inUsdPerM + output * m.outUsdPerM) * config().llm.usdChf) * markup();

interface Usage { prompt_tokens: number; completion_tokens: number; cost?: number }
function store(member: string, m: LlmModel, u: Usage, estimated: boolean) {
	const usd = typeof u.cost === 'number' ? u.cost : (u.prompt_tokens * m.inUsdPerM + u.completion_tokens * m.outUsdPerM) / 1e6;
	const upstream = Math.ceil(usd * config().llm.usdChf * 1e6 - 1e-6);
	run('INSERT INTO llm_usage (member_id, month, model, prompt_tokens, completion_tokens, upstream_micro, billed_micro, estimated, mock, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
		member, currentMonth(), m.alias, u.prompt_tokens, u.completion_tokens, upstream, Math.ceil(upstream * markup()), estimated, isDev(), now());
}

export async function chat(request: Request): Promise<Response> {
	const auth = authenticate(request);
	if (auth instanceof Response) return auth;
	const { member } = auth;
	let body: any;
	try {
		body = await request.json();
	} catch {
		return fail(400, 'The request body is not valid JSON.', 'invalid_request_error');
	}
	if (!Array.isArray(body?.messages) || !body.messages.length) return fail(400, 'messages is missing.', 'invalid_request_error');
	const c = config().llm;
	const wanted = body.model || c.defaultModel;
	const model = c.models.find((m) => m.alias === wanted);
	if (!model) return fail(404, `The model "${String(wanted).slice(0, 80)}" does not exist. Use one of: ${c.models.map((m) => m.alias).join(', ')}.`, 'model_not_found');

	const budget = budgetOf(member);
	const left = budget.limitMicro - budget.spentMicro - (reserved.get(member) ?? 0);
	const input = estimateTokens(body.messages) + estimateTokens(body.tools ?? '');
	const inputCost = billedMicro(model, input, 0);
	const perOutput = Math.max(billedMicro(model, 0, 1), 1e-6);
	const affordable = Math.floor((left - inputCost) / perOutput);
	// An answer shorter than this is no use, so stop before paying for the input.
	if (affordable < 16)
		return fail(402, `This month's AI budget of ${chf(Math.round(budget.limitMicro / MICRO))} is used up. Add credit at ${config().siteUrl}/account#llm, or wait until next month.`, 'insufficient_quota', { topup_url: `${config().siteUrl}/account#llm` });
	const asked = Number(body.max_completion_tokens ?? body.max_tokens) || 16384;
	const maxTokens = Math.min(asked, affordable);
	const hold = Math.ceil(inputCost + maxTokens * perOutput);
	reserve(member, hold);
	let released = false;
	const release = () => {
		if (!released) reserve(member, -hold);
		released = true;
	};
	try {
		return isDev() ? mock(member, model, body, input, maxTokens, release) : await live(request, member, model, body, input, maxTokens, release);
	} catch (e) {
		release();
		log.error('chat request failed', { err: e, model: model.alias });
		return fail(502, 'The model provider did not answer. Try again in a moment.', 'upstream_error');
	}
}

async function live(request: Request, member: string, model: LlmModel, body: any, input: number, maxTokens: number, release: () => void): Promise<Response> {
	const c = config().llm;
	if (!c.apiKey) {
		release();
		return fail(503, 'The LLM service is not set up yet. Heimcloud has been told.', 'not_configured');
	}
	const { max_tokens: _a, max_completion_tokens: _b, user: _c, ...rest } = body;
	const call = llmCall('openrouter', model.upstream, 'proxy');
	const upstream = await fetch(`${c.upstreamUrl}/chat/completions`, {
		method: 'POST',
		signal: AbortSignal.any([request.signal, AbortSignal.timeout(600000)]),
		headers: { authorization: `Bearer ${c.apiKey}`, 'content-type': 'application/json', 'x-title': 'Heimcloud' },
		body: JSON.stringify({
			...rest, model: model.upstream, max_tokens: maxTokens,
			usage: { include: true },
			// Only providers that do not keep or train on prompts.
			provider: { data_collection: 'deny' },
			...(body.stream ? { stream_options: { include_usage: true } } : {})
		})
	}).catch((e) => {
		call.fail(e);
		call.end();
		throw e;
	});
	if (!upstream.ok || !upstream.body) {
		const text = await upstream.text();
		release();
		call.fail(new Error(`HTTP ${upstream.status}`), upstream.status);
		call.end();
		log.warn('OpenRouter refused a request', { status: upstream.status, body: text.slice(0, 300) });
		// Our own key or balance is not the member's problem to fix.
		if ([401, 402, 403].includes(upstream.status)) return fail(502, 'The model provider refused our account. Heimcloud has been told.', 'upstream_error');
		return new Response(text, { status: upstream.status, headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json' } });
	}
	const finish = (u: any, estimated: boolean) => {
		store(member, model, { prompt_tokens: u.prompt_tokens ?? input, completion_tokens: u.completion_tokens ?? 0, cost: u.cost }, estimated);
		release();
		call.usage = u;
		call.end();
	};
	if (!body.stream) {
		const json: any = await upstream.json();
		finish(json.usage ?? { prompt_tokens: input, completion_tokens: estimateTokens(json.choices) }, !json.usage);
		return Response.json({ ...json, model: model.alias });
	}
	return sse(meter(upstream.body, input, finish));
}

/** Passes an SSE stream through unchanged and books its usage exactly once, also when the client leaves early. */
export function meter(source: ReadableStream<Uint8Array>, input: number, finish: (usage: any, estimated: boolean) => void): ReadableStream<Uint8Array> {
	const reader = source.getReader();
	const dec = new TextDecoder();
	let buffer = '';
	let usage: any = null;
	let chars = 0;
	let closed = false;
	const line = (l: string) => {
		if (!l.startsWith('data:') || l.includes('[DONE]')) return;
		try {
			const j = JSON.parse(l.slice(5));
			if (j.usage) usage = j.usage;
			const d = j.choices?.[0]?.delta;
			if (d) chars += Buffer.byteLength(`${d.content ?? ''}${d.reasoning ?? ''}${d.tool_calls ? JSON.stringify(d.tool_calls) : ''}`);
		} catch { /* A comment or keep-alive line. */ }
	};
	const end = () => {
		if (closed) return;
		closed = true;
		if (buffer) line(buffer);
		finish(usage ?? { prompt_tokens: input, completion_tokens: Math.ceil(chars / 3.5) }, !usage);
	};
	return new ReadableStream({
		async pull(ctl) {
			try {
				const { done, value } = await reader.read();
				if (done) {
					end();
					return ctl.close();
				}
				buffer += dec.decode(value, { stream: true });
				const lines = buffer.split('\n');
				buffer = lines.pop()!;
				lines.forEach(line);
				ctl.enqueue(value);
			} catch (e) {
				end();
				ctl.error(e);
			}
		},
		async cancel(reason) {
			end();
			await reader.cancel(reason).catch(() => {});
		}
	});
}
const sse = (body: ReadableStream<Uint8Array>) =>
	new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' } });

function mock(member: string, model: LlmModel, body: any, input: number, maxTokens: number, release: () => void): Response {
	const last = [...body.messages].reverse().find((m: any) => m.role === 'user')?.content;
	const asked = (typeof last === 'string' ? last : JSON.stringify(last ?? '')).slice(0, 120);
	const words = `This is a sandbox answer from ${model.alias}. No model was called and nothing was paid. You asked: "${asked}"`.split(/(?<= )/).slice(0, maxTokens);
	const content = words.join('');
	const usage = { prompt_tokens: input, completion_tokens: estimateTokens(content), total_tokens: input + estimateTokens(content) };
	const base = { id: `chatcmpl-sandbox-${crypto.randomUUID().slice(0, 8)}`, created: Math.floor(Date.now() / 1000), model: model.alias };
	const done = () => {
		store(member, model, usage, false);
		release();
	};
	if (!body.stream) {
		done();
		return Response.json({ ...base, object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }], usage });
	}
	const enc = new TextEncoder();
	const chunk = (choices: unknown[], extra = {}) => enc.encode(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices, ...extra })}\n\n`);
	return sse(new ReadableStream({
		start(ctl) {
			ctl.enqueue(chunk([{ index: 0, delta: { role: 'assistant', content: '' }, finish_reason: null }]));
			for (const w of words) ctl.enqueue(chunk([{ index: 0, delta: { content: w }, finish_reason: null }]));
			ctl.enqueue(chunk([{ index: 0, delta: {}, finish_reason: 'stop' }]));
			ctl.enqueue(chunk([], { usage }));
			ctl.enqueue(enc.encode('data: [DONE]\n\n'));
			ctl.close();
			done();
		}
	}));
}

/** Books what OpenRouter cost up to yesterday. Works on running totals, so small days are not lost to rounding. */
export function bookLlmCosts(day = today()) {
	// created_at is UTC; the day boundary in the books is good enough at UTC midnight.
	const used = get<{ s: number }>('SELECT COALESCE(SUM(upstream_micro),0) AS s FROM llm_usage WHERE substr(created_at,1,10) < ?', day)!.s;
	const booked = get<{ s: number }>("SELECT COALESCE(SUM(amount),0) AS s FROM ledger_entries WHERE source = 'llm'")!.s;
	const due = Math.round(used / MICRO) - booked;
	if (due > 0) book({ date: new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10), kind: 'expense', category: 'llm_cogs', description: `OpenRouter-Nutzung${isDev() ? ' (Sandbox)' : ''}`, amount: due, counterparty: 'OpenRouter', source: 'llm', ref: `llm:${day}` });
}
