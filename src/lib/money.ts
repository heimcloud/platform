/** All amounts are integers in Rappen (1/100 CHF). */
export function chf(rappen: number, opts: { sign?: boolean } = {}): string {
	const abs = Math.abs(Math.round(rappen));
	const francs = Math.floor(abs / 100)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, '’');
	const cents = (abs % 100).toString().padStart(2, '0');
	const sign = rappen < 0 ? '−' : opts.sign && rappen > 0 ? '+' : '';
	return `${sign}CHF ${francs}.${cents}`;
}

/** Parses "1'234.50", "1234,5" or "12". Returns null for anything else. */
export function parseChf(input: string): number | null {
	const s = input.trim().replace(/['’\s]/g, '').replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
	const [f, c = ''] = s.split('.');
	const value = Number(f) * 100 + Number(c.padEnd(2, '0'));
	return Number.isSafeInteger(value) ? value : null;
}
