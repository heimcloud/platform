import { beforeEach, expect, test, vi, afterEach } from 'vitest';
import { all, get, run } from '../src/lib/server/db.ts';
import { bookLlmCosts, budgetOf, chat, meter } from '../src/lib/server/llm.ts';
import { ensureLlmKey } from '../src/lib/server/provision.ts';
import { currentMonth, now } from '../src/lib/server/time.ts';
import { fresh, member } from './setup.ts';

let key = '';
let id = '';
const setup = (env = {}) => {
	fresh(env);
	id = member('mia@example.org', ['llm-month']).id;
	key = ensureLlmKey(id);
};
beforeEach(() => setup());
afterEach(() => vi.unstubAllGlobals());
const req = (body: object, k = key) => new Request('https://x/v1/chat/completions', { method: 'POST', headers: { authorization: `Bearer ${k}` }, body: JSON.stringify({ messages: [{ role: 'user', content: 'Hallo' }], ...body }) });
const spend = (billed: number) => run('INSERT INTO llm_usage (member_id, month, model, prompt_tokens, completion_tokens, upstream_micro, billed_micro, mock, created_at) VALUES (?,?,?,1,1,?,?,1,?)', id, currentMonth(), 'x', billed, billed, now());

test('only a valid key with an active service may call', async () => {
	expect((await chat(req({}, 'hc_llm_wrong'))).status).toBe(401);
	run("UPDATE entitlements SET status = 'ended'");
	expect((await chat(req({}))).status).toBe(403);
});
test('the sandbox answers in OpenAI format and records usage', async () => {
	const r = await chat(req({}));
	const j = await r.json();
	expect(j).toMatchObject({ object: 'chat.completion', model: 'heimcloud-smart', choices: [{ message: { role: 'assistant' } }] });
	expect(j.usage.completion_tokens).toBeGreaterThan(0);
	const u = get<any>('SELECT * FROM llm_usage')!;
	expect(u).toMatchObject({ mock: 1, model: 'heimcloud-smart', prompt_tokens: j.usage.prompt_tokens });
	// The whole CHF 5.00 goes into model use.
	expect(u.billed_micro).toBe(u.upstream_micro);
	expect(budgetOf(id)).toMatchObject({ requests: 1, limitMicro: 5_000_000 });
});
test('a smaller budget at the provider is still shown as CHF 5.00', async () => {
	setup({ LLM_MONTHLY_BUDGET_CHF: '2.50' });
	await chat(req({}));
	const u = get<any>('SELECT * FROM llm_usage')!;
	expect(u.billed_micro).toBe(u.upstream_micro * 2);
	expect(budgetOf(id).limitMicro).toBe(5_000_000);
});
test('streams server-sent events with usage in the last chunk', async () => {
	const r = await chat(req({ stream: true, model: 'heimcloud-fast' }));
	expect(r.headers.get('content-type')).toContain('text/event-stream');
	const text = await r.text();
	expect(text.trim().endsWith('data: [DONE]')).toBe(true);
	expect(text).toContain('"usage":{');
	expect(all('SELECT * FROM llm_usage')).toHaveLength(1);
});
test('402 when the month is used up, and a top-up opens it again', async () => {
	spend(5_000_000);
	const r = await chat(req({}));
	expect(r.status).toBe(402);
	expect((await r.json()).error).toMatchObject({ type: 'insufficient_quota', topup_url: 'https://dev.heimcloud.site/account#llm' });
	run('INSERT INTO llm_topups (member_id, month, amount, created_at) VALUES (?,?,500,?)', id, currentMonth(), now());
	expect((await chat(req({}))).status).toBe(200);
	expect(budgetOf(id).limitMicro).toBe(10_000_000);
});
test('unknown models and broken bodies are refused', async () => {
	expect((await chat(req({ model: 'gpt-x' }))).status).toBe(404);
	expect((await chat(req({ messages: [] }))).status).toBe(400);
});

const live = { PLATFORM_MODE: 'prod', LLM_UPSTREAM_API_KEY: 'or-key' };
test('production sends the alias to its model, caps the answer to the budget and books the real cost', async () => {
	setup(live);
	spend(4_990_000);
	const seen: any[] = [];
	vi.stubGlobal('fetch', async (url: string, init: any) => {
		seen.push({ url, auth: init.headers.authorization, body: JSON.parse(init.body) });
		return Response.json({ model: 'anthropic/claude-haiku-5.5', choices: [], usage: { prompt_tokens: 100, completion_tokens: 50, cost: 0.002 } });
	});
	const j = await (await chat(req({ model: 'heimcloud-fast', max_tokens: 1e6, max_completion_tokens: 9e6 }))).json();
	expect(j.model).toBe('heimcloud-fast');
	expect(seen[0]).toMatchObject({ url: 'https://openrouter.ai/api/v1/chat/completions', auth: 'Bearer or-key', body: { model: 'anthropic/claude-haiku-5.5', provider: { data_collection: 'deny' } } });
	// 10 000 micro-CHF left at CHF 0.45 per million output tokens.
	expect(seen[0].body.max_tokens).toBeLessThan(22300);
	expect(seen[0].body).not.toHaveProperty('max_completion_tokens');
	expect(get<any>('SELECT * FROM llm_usage ORDER BY id DESC LIMIT 1')).toMatchObject({ prompt_tokens: 100, completion_tokens: 50, upstream_micro: 1800, mock: 0 });
});
test('parallel calls cannot share the same last Rappen', async () => {
	setup(live);
	spend(4_900_000);
	let release = () => {};
	const gate = new Promise<void>((r) => (release = r));
	vi.stubGlobal('fetch', async () => { await gate; return Response.json({ choices: [], usage: { prompt_tokens: 1, completion_tokens: 1, cost: 0 } }); });
	const first = chat(req({ max_tokens: 1e6 }));
	await new Promise((r) => setTimeout(r, 5));
	expect((await chat(req({ max_tokens: 1e6 }))).status).toBe(402);
	release();
	expect((await first).status).toBe(200);
	expect((await chat(req({ max_tokens: 10 }))).status).toBe(200);
});
test('without an API key members get a clear 503, and an upstream failure costs nothing', async () => {
	setup({ PLATFORM_MODE: 'prod' });
	expect((await chat(req({}))).status).toBe(503);
	setup(live);
	vi.stubGlobal('fetch', async () => new Response('{}', { status: 402 }));
	expect((await chat(req({}))).status).toBe(502);
	expect(all('SELECT * FROM llm_usage')).toEqual([]);
});
test('a stream split in odd places is metered, also when the client leaves', async () => {
	const enc = new TextEncoder();
	const bytes = enc.encode('data: {"choices":[{"delta":{"content":"Grüezi mitenand"}}]}\n\ndata: {"choices":[],"usage":{"prompt_tokens":5,"completion_tokens":7,"cost":0.1}}\n\ndata: [DONE]\n\n');
	const src = () => new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += 9) c.enqueue(bytes.slice(i, i + 9)); c.close(); } });
	const done: any[] = [];
	const out = await new Response(meter(src(), 5, (u, e) => done.push([u, e]))).text();
	expect(out).toBe(new TextDecoder().decode(bytes));
	expect(done).toEqual([[{ prompt_tokens: 5, completion_tokens: 7, cost: 0.1 }, false]]);
	const r = meter(src(), 5, (u, e) => done.push([u, e])).getReader();
	await r.read();
	await r.cancel();
	expect(done[1][1]).toBe(true);
	expect(done).toHaveLength(2);
});
test('daily costs are booked from running totals, once per day', () => {
	run("INSERT INTO llm_usage (member_id, month, model, prompt_tokens, completion_tokens, upstream_micro, billed_micro, mock, created_at) VALUES (?,'2027-01','x',1,1,14000,1,0,'2027-01-01T10:00:00.000Z'), (?,'2027-01','x',1,1,14000,1,0,'2027-01-02T10:00:00.000Z')", id, id);
	bookLlmCosts('2027-01-02');
	bookLlmCosts('2027-01-02');
	bookLlmCosts('2027-01-03');
	expect(all('SELECT date, amount FROM ledger_entries')).toEqual([{ date: '2027-01-01', amount: 1 }, { date: '2027-01-02', amount: 2 }]);
});
