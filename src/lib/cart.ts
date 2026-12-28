import {
	FLASH_PRICE, HARDWARE, MOUNTS, SHIPPING_CHF15, STORAGE, domainPrice, normalizeDomain, plan, PLANS,
	type HardwareId, type Interval, type MountId, type PlanId, type StorageId, type Text
} from '#lib/catalog.ts';

export interface Cart {
	hardware?: { base: HardwareId; storage: StorageId; mount: MountId };
	flash?: { device: string };
	plans: PlanId[];
	domains: string[];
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
	if (h && own(HARDWARE, h.base) && own(STORAGE, h.storage) && own(MOUNTS, h.mount)) {
		if ((HARDWARE[h.base as HardwareId].storage as readonly string[]).includes(h.storage))
			c.hardware = { base: h.base as HardwareId, storage: h.storage as StorageId, mount: h.mount as MountId };
	}
	if (r.flash && typeof r.flash === 'object') c.flash = { device: String(r.flash.device ?? '').slice(0, 120) };
	const byService = new Map<string, PlanId>();
	for (const p of Array.isArray(r.plans) ? r.plans : []) if (own(PLANS, p)) byService.set(plan(p as PlanId).service, p as PlanId);
	c.plans = [...byService.values()];
	const names = (v: unknown) =>
		[...new Set((Array.isArray(v) ? v : []).map((d) => normalizeDomain(String(d))))].filter(
			(d): d is string => d !== null && domainPrice(d) !== null
		).slice(0, MAX_DOMAINS);
	c.domains = names(r.domains);
	c.renewals = names(r.renewals).filter((d) => !c.domains.includes(d)).slice(0, MAX_DOMAINS - c.domains.length);
	if (r.topup === 500 || r.topup === 1000) c.topup = r.topup;
	return c;
}

/** One line per thing bought. Nothing is folded into another line or into metadata. */
export function priceCart(cart: Cart): { lines: Line[]; total: number } {
	const lines: Line[] = [];
	if (cart.hardware) {
		const { base, storage, mount } = cart.hardware;
		lines.push({ sku: `hw-${base}`, category: 'hardware', name: HARDWARE[base].name, amount: HARDWARE[base].price });
		lines.push({ sku: `storage-${storage}`, category: 'hardware', name: STORAGE[storage].name, amount: STORAGE[storage].price });
		lines.push({ sku: `mount-${mount}`, category: 'hardware', name: MOUNTS[mount].name, amount: MOUNTS[mount].price });
		lines.push({ sku: 'ship-postpac', category: 'shipping', name: { de: 'PostPac Priority Schweiz', en: 'PostPac Priority Switzerland' }, amount: SHIPPING_CHF15 });
	}
	if (cart.flash)
		lines.push({
			sku: 'flash-service', category: 'flash', amount: FLASH_PRICE,
			name: { de: 'Einsende-Service: Neo-Installation inkl. Rückversand', en: 'Mail-in service: Neo installation incl. return shipping' }
		});
	for (const id of cart.plans) {
		const p = plan(id);
		lines.push({ sku: id, category: 'service', name: p.name, amount: p.price, interval: p.interval });
	}
	for (const d of cart.domains)
		lines.push({ sku: `domain-${d}`, category: 'domain', domain: d, amount: domainPrice(d)!, name: { de: `Domain ${d}, 1 Jahr`, en: `Domain ${d}, 1 year` } });
	for (const d of cart.renewals)
		lines.push({ sku: `renew-${d}`, category: 'domain', domain: d, amount: domainPrice(d)!, name: { de: `Verlängerung ${d}, 1 Jahr`, en: `Renewal ${d}, 1 year` } });
	if (cart.topup)
		lines.push({ sku: `topup-${cart.topup}`, category: 'topup', amount: cart.topup, name: { de: 'LLM-Guthaben, einmalig', en: 'LLM credit, one-time' } });
	return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}

export const needsShipping = (c: Cart) => !!(c.hardware || c.flash);
