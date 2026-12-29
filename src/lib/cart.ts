import {
	FLASH_PRICE, HARDWARE, RESTORE_PRICE, SHIPPING_CHF15, STORAGE, domainPrice, normalizeDomain, normalizeOwnDomain, plan, PLANS,
	type ExtraStorageId, type HardwareId, type Interval, type PlanId, type StorageId, type Text
} from '#lib/catalog.ts';

export interface Cart {
	hardware?: { base: HardwareId; storage: StorageId; storage2?: ExtraStorageId; restore?: boolean };
	flash?: { device: string; restore?: boolean };
	plans: PlanId[];
	/** Names to register. */
	domains: string[];
	/** A domain the buyer owns already. It costs nothing, so it is not a line. */
	existingDomain?: string;
	renewals: string[];
	topup?: 500 | 1000;
}
export type Category = 'hardware' | 'flash' | 'shipping' | 'service' | 'domain' | 'topup';
export interface Line {
	sku: string;
	category: Category;
	name: Text;
	amount: number;
	/** Set for a subscription; absent for a one-time item. */
	interval?: Interval;
	domain?: string;
}

export const emptyCart = (): Cart => ({ plans: [], domains: [], renewals: [] });
export const isEmpty = (c: Cart) => priceCart(c).lines.length === 0;
export const MAX_DOMAINS = 10;

const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.hasOwn(o, k);

/** Rebuilds a cart from untrusted data. Unknown products are dropped. */
export function parseCart(raw: unknown): Cart {
	const c = emptyCart();
	if (!raw || typeof raw !== 'object') return c;
	const r = raw as Record<string, any>;
	const h = r.hardware;
	if (h && own(HARDWARE, h.base) && own(STORAGE, h.storage)) {
		const spec = HARDWARE[h.base as HardwareId];
		const allowed = spec.storage as readonly string[];
		if (allowed.includes(h.storage)) {
			const storage = h.storage as StorageId;
			const hw: NonNullable<Cart['hardware']> = { base: h.base as HardwareId, storage };
			if (spec.bays > 1 && storage !== 'own' && own(STORAGE, h.storage2) && h.storage2 !== 'own' && allowed.includes(h.storage2))
				hw.storage2 = h.storage2 as ExtraStorageId;
			if (storage !== 'own' && h.restore === true) hw.restore = true;
			c.hardware = hw;
		}
	}
	if (r.flash && typeof r.flash === 'object') {
		const f: NonNullable<Cart['flash']> = { device: String(r.flash.device ?? '').slice(0, 120) };
		if (r.flash.restore === true) f.restore = true;
		c.flash = f;
	}
	const byService = new Map<string, PlanId>();
	for (const p of Array.isArray(r.plans) ? r.plans : []) if (own(PLANS, p)) byService.set(plan(p as PlanId).service, p as PlanId);
	c.plans = [...byService.values()];
	const names = (v: unknown) =>
		[...new Set((Array.isArray(v) ? v : []).map((d) => normalizeDomain(String(d))))].filter(
			(d): d is string => d !== null && domainPrice(d) !== null
		).slice(0, MAX_DOMAINS);
	const existing = typeof r.existingDomain === 'string' ? normalizeOwnDomain(r.existingDomain.slice(0, 300)) : null;
	if (existing) c.existingDomain = existing;
	c.domains = names(r.domains).filter((d) => d !== existing);
	c.renewals = names(r.renewals).filter((d) => !c.domains.includes(d)).slice(0, MAX_DOMAINS - c.domains.length);
	if (r.topup === 500 || r.topup === 1000) c.topup = r.topup;
	return c;
}

/** One line per thing bought. Nothing is folded into another line or into metadata. */
export function priceCart(cart: Cart): { lines: Line[]; total: number } {
	const lines: Line[] = [];
	if (cart.hardware) {
		const { base, storage, storage2, restore } = cart.hardware;
		lines.push({ sku: `hw-${base}`, category: 'hardware', name: HARDWARE[base].name, amount: HARDWARE[base].price });
		lines.push({ sku: `storage-${storage}`, category: 'hardware', name: STORAGE[storage].name, amount: STORAGE[storage].price });
		if (storage2)
			lines.push({
				sku: `storage2-${storage2}`, category: 'hardware', amount: STORAGE[storage2].price,
				name: { de: `2. Disk: ${STORAGE[storage2].name.de}`, en: `2nd drive: ${STORAGE[storage2].name.en}` }
			});
		if (restore)
			lines.push({
				sku: 'hw-restore', category: 'hardware', amount: RESTORE_PRICE,
				name: { de: 'Backup-Wiederherstellung auf der neuen Box', en: 'Backup restore onto the new box' }
			});
		lines.push({ sku: 'ship-postpac', category: 'shipping', name: { de: 'PostPac Priority Schweiz', en: 'PostPac Priority Switzerland' }, amount: SHIPPING_CHF15 });
	}
	if (cart.flash) {
		lines.push({
			sku: 'flash-service', category: 'flash', amount: FLASH_PRICE,
			name: { de: 'Einsende-Service: Neo-Installation inkl. Rückversand', en: 'Mail-in service: Neo installation incl. return shipping' }
		});
		if (cart.flash.restore)
			lines.push({
				sku: 'flash-restore', category: 'flash', amount: RESTORE_PRICE,
				name: { de: 'Backup-Wiederherstellung auf deinem Gerät', en: 'Backup restore onto your device' }
			});
	}
	for (const id of cart.plans) {
		const p = plan(id);
		lines.push({ sku: id, category: 'service', name: p.name, amount: p.price, interval: p.interval });
	}
	for (const d of cart.domains)
		lines.push({ sku: `domain-${d}`, category: 'domain', domain: d, amount: domainPrice(d)!, name: { de: `Domain ${d}, 1 Jahr`, en: `Domain ${d}, 1 year` } });
	for (const d of cart.renewals)
		lines.push({ sku: `renew-${d}`, category: 'domain', domain: d, amount: domainPrice(d)!, name: { de: `Verlängerung ${d}, 1 Jahr`, en: `Renewal ${d}, 1 year` } });
	if (cart.topup)
		lines.push({ sku: `topup-${cart.topup}`, category: 'topup', amount: cart.topup, name: { de: 'KI-Guthaben, einmalig', en: 'AI credit, one-time' } });
	return { lines, total: sum(lines) };
}

/** How often a price is due, as the buyer sees it. */
export type Cadence = 'once' | Interval;
export const CADENCES: Cadence[] = ['once', 'month', 'year'];
/** A domain is paid per year too, but it is not a subscription: it never renews on its own. */
export const cadenceOf = (l: Pick<Line, 'category' | 'interval'>): Cadence => l.interval ?? (l.category === 'domain' ? 'year' : 'once');
export const splitLines = (lines: Line[]): Record<Cadence, Line[]> => ({
	once: lines.filter((l) => cadenceOf(l) === 'once'),
	month: lines.filter((l) => cadenceOf(l) === 'month'),
	year: lines.filter((l) => cadenceOf(l) === 'year')
});
export const sum = (lines: Line[]) => lines.reduce((s, l) => s + l.amount, 0);
export const splitTotals = (lines: Line[]): Record<Cadence, number> => {
	const { once, month, year } = splitLines(lines);
	return { once: sum(once), month: sum(month), year: sum(year) };
};
/** Every domain the buyer picked, the one they bring along first. */
export const cartDomains = (c: Cart): string[] => [...(c.existingDomain ? [c.existingDomain] : []), ...c.domains];

/** A box ordered without a drive ships without Neo: there is nothing to install it on. */
export const withoutDrive = (lines: Pick<Line, 'sku'>[]) => lines.some((l) => l.sku === 'storage-own');

export const needsShipping = (c: Cart) => !!(c.hardware || c.flash);
