import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './config.ts';
import { all, get, run, setting } from './db.ts';
import { now, today, zurichDate } from './time.ts';

export const INCOME = {
	hardware: 'Hardware', flash: 'Einsende-Service', shipping: 'Versand', service: 'Club-Dienste', domain: 'Domains', topup: 'LLM-Guthaben',
	donation: 'Spenden', dues: 'Mitgliederbeiträge', interest: 'Zinsen', other_income: 'Übrige Einnahmen', refund: 'Rückerstattungen (Minderung)'
} as const;
export const EXPENSE = {
	stripe_fee: 'Stripe-Gebühren', llm_cogs: 'LLM-Einkauf (OpenRouter)', domain_cost: 'Domain-Einkauf', vps: 'Server und VPS', airvpn: 'AirVPN',
	rsyncnet: 'rsync.net', parts: 'Hardware-Einkauf', post: 'Schweizer Post', bank: 'Bankspesen', other_expense: 'Übriger Aufwand'
} as const;
export type Kind = 'income' | 'expense';
export const categoryLabel = (c: string): string => ({ ...INCOME, ...EXPENSE })[c as keyof typeof INCOME] ?? c;

export interface Entry {
	id: number; date: string; kind: Kind; category: string; description: string; amount: number;
	counterparty: string; source: string; source_ref: string | null; estimated: number; receipt: string | null;
}

/** Books once per `ref`. Returns false when that reference is already in the books. */
export function book(e: { date?: string; kind: Kind; category: string; description: string; amount: number; counterparty?: string; source: string; ref?: string; estimated?: boolean; receipt?: string }): boolean {
	if (!Number.isInteger(e.amount)) throw new Error(`Ledger amounts are whole Rappen, got ${e.amount}`);
	if (e.amount === 0) return false;
	return run(
		`INSERT INTO ledger_entries (date, kind, category, description, amount, counterparty, source, source_ref, estimated, receipt, created_at)
		 VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (source_ref) DO NOTHING`,
		e.date ?? today(), e.kind, e.category, e.description, e.amount, e.counterparty ?? '', e.source, e.ref, !!e.estimated, e.receipt, now()
	) === 1;
}

/** Card fee for Swiss cards when Stripe has not told us the real one. */
export const estimateFee = (amount: number) => Math.round(amount * 0.029) + 30;

const RECEIPT_TYPES: Record<string, string> = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
export async function saveReceipt(file: File, date: string): Promise<string> {
	const ext = RECEIPT_TYPES[file.type];
	if (!ext) throw new Error('A receipt must be a PDF, PNG, JPEG or WebP file.');
	if (file.size > 10 * 1024 * 1024) throw new Error('A receipt can be at most 10 MB.');
	const year = date.slice(0, 4);
	const dir = join(config().dataDir, 'receipts', year);
	mkdirSync(dir, { recursive: true });
	const name = `${date}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
	writeFileSync(join(dir, name), Buffer.from(await file.arrayBuffer()), { mode: 0o600 });
	return `${year}/${name}`;
}

export const entries = (year: string) => all<Entry>("SELECT * FROM ledger_entries WHERE substr(date,1,4) = ? ORDER BY date DESC, id DESC", year);

export interface YearReport {
	year: string;
	income: { category: string; label: string; amount: number }[];
	expense: { category: string; label: string; amount: number }[];
	incomeTotal: number; expenseTotal: number; result: number;
	opening: number; closing: number; receivables: number; inventory: number; liabilities: number; netAssets: number;
	estimated: number;
}
export interface YearBalance { opening: number; receivables: number; inventory: number; liabilities: number }
export const yearBalance = (year: string) => setting<YearBalance>(`balance:${year}`, { opening: 0, receivables: 0, inventory: 0, liabilities: 0 });

export function yearReport(year: string): YearReport {
	const sums = all<{ kind: Kind; category: string; amount: number }>(
		"SELECT kind, category, SUM(amount) AS amount FROM ledger_entries WHERE substr(date,1,4) = ? GROUP BY kind, category ORDER BY amount DESC", year
	).map((r) => ({ ...r, label: categoryLabel(r.category) }));
	const income = sums.filter((s) => s.kind === 'income');
	const expense = sums.filter((s) => s.kind === 'expense');
	const incomeTotal = income.reduce((s, r) => s + r.amount, 0);
	const expenseTotal = expense.reduce((s, r) => s + r.amount, 0);
	const b = yearBalance(year);
	const closing = b.opening + incomeTotal - expenseTotal;
	return {
		year, income, expense, incomeTotal, expenseTotal, result: incomeTotal - expenseTotal,
		...b, closing, netAssets: closing + b.receivables + b.inventory - b.liabilities,
		estimated: get<{ n: number }>("SELECT COUNT(*) AS n FROM ledger_entries WHERE estimated = 1 AND substr(date,1,4) = ?", year)!.n
	};
}

/** Turnover of the last 12 months, for the CHF 100 000 VAT threshold. Donations and dues do not count. */
export function rollingRevenue(at = new Date()): number {
	const from = zurichDate(new Date(Date.UTC(at.getUTCFullYear() - 1, at.getUTCMonth(), at.getUTCDate())));
	return get<{ s: number }>(
		"SELECT COALESCE(SUM(amount),0) AS s FROM ledger_entries WHERE kind = 'income' AND category NOT IN ('donation','dues','interest') AND date > ?", from
	)!.s;
}

const cell = (v: unknown) => {
	let s = String(v ?? '');
	// A leading = + - @ would run as a formula in a spreadsheet.
	if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
	return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** Semicolon-separated with a BOM: opens correctly in a Swiss Excel. */
export function exportCsv(year: string): string {
	const rows = all<Entry>("SELECT * FROM ledger_entries WHERE substr(date,1,4) = ? ORDER BY date, id", year).map((e) =>
		[e.date, e.id, e.kind === 'income' ? 'Einnahme' : 'Ausgabe', categoryLabel(e.category), e.description, e.counterparty,
			e.kind === 'income' ? (e.amount / 100).toFixed(2) : '', e.kind === 'expense' ? (e.amount / 100).toFixed(2) : '',
			e.estimated ? 'ja' : '', e.receipt ?? '', e.source_ref ?? ''].map(cell).join(';')
	);
	const r = yearReport(year);
	return '\ufeff' + [
		'Datum;Nr;Art;Kategorie;Beschreibung;Gegenpartei;Einnahme CHF;Ausgabe CHF;Geschätzt;Beleg;Referenz', ...rows,
		`;;;Total;;;${(r.incomeTotal / 100).toFixed(2)};${(r.expenseTotal / 100).toFixed(2)};;;`,
		`;;;Ergebnis;;;${(r.result / 100).toFixed(2)};;;;`
	].join('\r\n') + '\r\n';
}

export interface OpenSubscription {
	id: string; email: string; member_id: string; service: string; plan: string; price: number; interval: 'month' | 'year'; status: string; period_end: string | null; source: string;
}
export function subscriptions() {
	const rows = all<OpenSubscription>(
		`SELECT e.id, m.email, e.member_id, e.service, e.plan, e.price, e.interval, e.status, e.period_end, e.source
		 FROM entitlements e JOIN members m ON m.id = e.member_id WHERE e.status <> 'ended' ORDER BY e.period_end`
	);
	// Manually granted services bring no money; cancelling ones will not renew.
	const paying = rows.filter((r) => r.source !== 'manual' && r.status !== 'cancelling');
	const arr = paying.reduce((s, r) => s + (r.interval === 'month' ? r.price * 12 : r.price), 0);
	return { rows, arr, mrr: Math.round(arr / 12) };
}
