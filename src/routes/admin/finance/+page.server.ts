import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseChf } from '#lib/money.ts';
import { all, get, saveSetting } from '#lib/server/db.ts';
import { text } from '#lib/server/http.ts';
import { EXPENSE, INCOME, book, entries, rollingRevenue, saveReceipt, subscriptions, yearBalance, yearReport, type Entry } from '#lib/server/ledger.ts';
import { today } from '#lib/server/time.ts';

const manualIncome = ['donation', 'dues', 'interest', 'other_income'] as const;
const manualExpense = ['vps', 'airvpn', 'rsyncnet', 'domain_cost', 'llm_cogs', 'parts', 'post', 'bank', 'other_expense'] as const;
export const load: PageServerLoad = ({ url }) => {
	const now = today().slice(0, 4);
	const year = /^\d{4}$/.test(url.searchParams.get('year') ?? '') ? url.searchParams.get('year')! : now;
	const years = [...new Set([now, year, ...all<{ y: string }>('SELECT DISTINCT substr(date,1,4) AS y FROM ledger_entries').map((r) => r.y)])].sort().reverse();
	return {
		year, years, today: today(), tab: url.searchParams.get('tab') === 'subscriptions' ? 'subscriptions' : 'books',
		report: yearReport(year), entries: entries(year), labels: { ...INCOME, ...EXPENSE } as Record<string, string>, balance: yearBalance(year),
		income: manualIncome.map((id) => ({ id, label: INCOME[id] })), expense: manualExpense.map((id) => ({ id, label: EXPENSE[id] })),
		rolling: rollingRevenue(), subs: subscriptions(),
		renewals: all<{ what: string; member_id: string; email: string; at: string; amount: number | null }>(
			`SELECT 'AirVPN account ' || v.username AS what, v.member_id, m.email, v.expires_at AS at, NULL AS amount FROM vpn_accounts v JOIN members m ON m.id = v.member_id WHERE v.expires_at IS NOT NULL
			 UNION ALL SELECT 'Domain ' || d.name, d.member_id, m.email, d.expires_at, d.price FROM domains d JOIN members m ON m.id = d.member_id WHERE d.kind = 'registered' AND d.status = 'active' ORDER BY at`)
	};
};
export const actions: Actions = {
	add: async ({ request }) => {
		const f = await request.formData();
		const category = text(f, 'category'), date = text(f, 'date', 10), description = text(f, 'description', 300);
		const amount = parseChf(text(f, 'amount', 20));
		const kind = (manualIncome as readonly string[]).includes(category) ? 'income' : (manualExpense as readonly string[]).includes(category) ? 'expense' : null;
		if (!kind || !/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date))) return fail(400, { problem: 'Choose a category and a date.' });
		if (!amount) return fail(400, { problem: 'Enter an amount such as 120.50.' });
		if (!description) return fail(400, { problem: 'Describe the entry in a few words.' });
		const file = f.get('receipt');
		let receipt: string | undefined;
		try {
			if (file instanceof File && file.size) receipt = await saveReceipt(file, date);
		} catch (e) {
			return fail(400, { problem: (e as Error).message });
		}
		book({ date, kind, category, description, amount, counterparty: text(f, 'counterparty', 120), source: 'manual', receipt });
		return { ok: 'Entry added.' };
	},
	reverse: async ({ request }) => {
		const id = Number(text(await request.formData(), 'id'));
		const e = get<Entry>('SELECT * FROM ledger_entries WHERE id = ?', id);
		if (!e || e.source === 'reversal') return fail(400, { problem: 'This entry cannot be reversed.' });
		const done = book({ date: today(), kind: e.kind, category: e.category, description: `Storno Nr. ${e.id}: ${e.description}`, amount: -e.amount, counterparty: e.counterparty, source: 'reversal', ref: `reversal:${e.id}` });
		return done ? { ok: `Entry ${e.id} reversed.` } : fail(400, { problem: 'This entry is already reversed.' });
	},
	balance: async ({ request }) => {
		const f = await request.formData();
		const year = text(f, 'year', 4);
		const v = Object.fromEntries((['opening', 'receivables', 'inventory', 'liabilities'] as const).map((k) => [k, parseChf(text(f, k, 20) || '0')]));
		if (!/^\d{4}$/.test(year) || Object.values(v).includes(null)) return fail(400, { problem: 'Enter amounts such as 1200.00.' });
		saveSetting(`balance:${year}`, v);
		return { ok: 'Assets saved.' };
	}
};
