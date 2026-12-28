import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { saveSetting } from '../src/lib/server/db.ts';
import { book, exportCsv, rollingRevenue, saveReceipt, subscriptions, yearReport } from '../src/lib/server/ledger.ts';
import { startEntitlement } from '../src/lib/server/provision.ts';
import { fresh, member } from './setup.ts';

let dir = '';
beforeEach(() => void (dir = fresh()));
const manual = (kind: 'income' | 'expense', category: string, amount: number, date: string, description = category, extra = {}) => book({ kind, category, amount, date, description, source: 'manual', ...extra });

test('donations, expenses and the statement of assets', () => {
	manual('income', 'donation', 20000, '2027-03-01');
	manual('income', 'hardware', 50000, '2027-04-01');
	manual('income', 'refund', -5000, '2027-04-02');
	manual('expense', 'vps', 6000, '2027-05-01');
	manual('expense', 'vps', 9999, '2026-12-31');
	saveSetting('balance:2027', { opening: 100000, receivables: 3000, inventory: 20000, liabilities: 1000 });
	expect(yearReport('2027')).toMatchObject({ incomeTotal: 65000, expenseTotal: 6000, result: 59000, closing: 159000, netAssets: 181000 });
	expect(yearReport('2026').result).toBe(-9999);
});
test('one reference is booked once; half Rappen are refused', () => {
	expect(manual('expense', 'post', 700, '2027-01-01', 'x', { ref: 'a' })).toBe(true);
	expect(manual('expense', 'post', 700, '2027-01-01', 'x', { ref: 'a' })).toBe(false);
	expect(() => manual('expense', 'post', 7.5, '2027-01-01')).toThrow(/whole Rappen/);
});
test('the CSV has every entry, the totals, and no spreadsheet formulas', () => {
	manual('income', 'donation', 12345, '2027-01-05', '=HYPERLINK("http://evil")');
	manual('expense', 'post', 1050, '2027-01-06', 'Paket; "Priority"');
	const lines = exportCsv('2027').split('\r\n');
	expect(lines[0].startsWith('\ufeffDatum;')).toBe(true);
	expect(lines[1]).toContain(`"'=HYPERLINK(""http://evil"")"`);
	expect(lines[1]).toContain('123.45');
	expect(lines[2]).toContain('"Paket; ""Priority"""');
	expect(lines[3]).toBe(';;;Total;;;123.45;10.50;;;');
	expect(lines[4]).toBe(';;;Ergebnis;;;112.95;;;;');
});
test('the 12-month turnover leaves out donations and old income', () => {
	const at = new Date('2027-06-15T12:00:00Z');
	manual('income', 'service', 1000, '2026-06-15');
	manual('income', 'service', 2000, '2026-06-16');
	manual('income', 'refund', -500, '2027-01-01');
	manual('income', 'donation', 90000, '2027-01-01');
	expect(rollingRevenue(at)).toBe(1500);
});
test('open subscriptions with monthly and yearly revenue', () => {
	const a = member('a@example.org');
	const b = member('b@example.org');
	startEntitlement({ memberId: a.id, plan: 'llm-month', source: 'stripe' });
	startEntitlement({ memberId: a.id, plan: 'vpn-year', source: 'stripe' });
	startEntitlement({ memberId: b.id, plan: 'backup-2000', source: 'manual' });
	const s = subscriptions();
	expect(s.rows).toHaveLength(3);
	expect(s).toMatchObject({ arr: 12000, mrr: 1000 });
});
test('receipts are stored by year, and only as documents', async () => {
	const path = await saveReceipt(new File(['%PDF'], '../../x.pdf', { type: 'application/pdf' }), '2027-02-03');
	expect(path).toMatch(/^2027\/2027-02-03-[0-9a-f]{8}\.pdf$/);
	expect(existsSync(join(dir, 'receipts', path))).toBe(true);
	expect(readFileSync(join(dir, 'receipts', path), 'utf8')).toBe('%PDF');
	await expect(saveReceipt(new File(['x'], 'x.html', { type: 'text/html' }), '2027-02-03')).rejects.toThrow(/PDF/);
});
