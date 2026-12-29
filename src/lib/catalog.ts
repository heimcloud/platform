// Everything the shop sells, with prices in Rappen. Shared by the pages and the
// server; the server always prices from here, never from what a browser sends.
export type Lang = 'de' | 'en';
export type Text = Record<Lang, string>;
export type Interval = 'month' | 'year';
export type ServiceId = 'streamproxy' | 'llm' | 'vpn' | 'backup' | 'mail';

/** `photo` names the picture in shots.ts, its caption in i18n.ts and its author in credits.ts. */
export const HARDWARE = {
	zimablade8: {
		price: 21900,
		name: { de: 'ZimaBlade NAS Kit (8 GB RAM)', en: 'ZimaBlade NAS Kit (8 GB RAM)' },
		fit: {
			de: 'Der günstige Einstieg mit 2-Bay-NAS-Rahmen: Fotos, Passwörter, Kalender und Backups für einen Haushalt.',
			en: 'The affordable start with 2-bay NAS tray: photos, passwords, calendars and backups for one household.'
		},
		specs: {
			de: ['Intel Celeron 7700 (Quad-Core)', '8 GB RAM', '1 × Gigabit Ethernet', '2 × SATA (2-Bay-Rahmen)'],
			en: ['Intel Celeron 7700 (Quad-Core)', '8 GB RAM', '1 × Gigabit Ethernet', '2 × SATA (2-bay tray)']
		},
		bays: 2,
		defaultStorage: 'sata1',
		storage: ['sata1', 'sata2', 'hdd4', 'hdd8', 'own'],
		photo: 'zimablade'
	},
	zimablade16: {
		price: 24900,
		name: { de: 'ZimaBlade NAS Kit (16 GB RAM)', en: 'ZimaBlade NAS Kit (16 GB RAM)' },
		fit: {
			de: 'Mehr Arbeitsspeicher für grössere Fotosammlungen, Immich-Suche, Paperless und mehrere Nutzer.',
			en: 'More memory for larger photo libraries, Immich search, Paperless and multiple users.'
		},
		specs: {
			de: ['Intel Celeron 7700 (Quad-Core)', '16 GB RAM', '1 × Gigabit Ethernet', '2 × SATA (2-Bay-Rahmen)'],
			en: ['Intel Celeron 7700 (Quad-Core)', '16 GB RAM', '1 × Gigabit Ethernet', '2 × SATA (2-bay tray)']
		},
		bays: 2,
		defaultStorage: 'sata1',
		storage: ['sata1', 'sata2', 'hdd4', 'hdd8', 'own'],
		photo: 'zimablade'
	},
	minipc: {
		price: 39900,
		name: { de: 'Compact x86 Mini-PC (16 GB RAM)', en: 'Compact x86 Mini-PC (16 GB RAM)' },
		fit: {
			de: 'Die meiste Rechenleistung, im geschlossenen Gehäuse und sehr leise.',
			en: 'The most computing power, in a closed case and very quiet.'
		},
		specs: { de: ['x86-64, Quad-Core', '16 GB RAM', '1 × Ethernet', '1 × M.2 NVMe'], en: ['x86-64, Quad-Core', '16 GB RAM', '1 × Ethernet', '1 × M.2 NVMe'] },
		bays: 1,
		defaultStorage: 'nvme1',
		storage: ['nvme1', 'nvme2', 'own'],
		photo: 'minipc'
	}
} as const;
export type HardwareId = keyof typeof HARDWARE;
export type BoxPhoto = (typeof HARDWARE)[HardwareId]['photo'];

export const STORAGE = {
	sata1: { price: 8900, name: { de: '1 TB SATA-SSD', en: '1 TB SATA SSD' }, means: { de: '≈ 250 000 Fotos', en: '≈ 250,000 photos' } },
	sata2: { price: 15900, name: { de: '2 TB SATA-SSD', en: '2 TB SATA SSD' }, means: { de: '≈ 500 000 Fotos', en: '≈ 500,000 photos' } },
	nvme1: { price: 8900, name: { de: '1 TB NVMe', en: '1 TB NVMe' }, means: { de: '≈ 250 000 Fotos', en: '≈ 250,000 photos' } },
	nvme2: { price: 15900, name: { de: '2 TB NVMe', en: '2 TB NVMe' }, means: { de: '≈ 500 000 Fotos', en: '≈ 500,000 photos' } },
	hdd4: { price: 11900, name: { de: '4 TB NAS-HDD', en: '4 TB NAS HDD' }, means: { de: '≈ 1 Million Fotos oder 800 Filme', en: '≈ 1 million photos or 800 films' } },
	hdd8: { price: 19900, name: { de: '8 TB NAS-HDD', en: '8 TB NAS HDD' }, means: { de: '≈ 2 Millionen Fotos oder 1600 Filme', en: '≈ 2 million photos or 1,600 films' } },
	own: { price: 0, name: { de: 'Eigene Disk', en: 'Bring my own drive' }, means: { de: 'Ohne vorinstalliertes Neo. Du baust deine Disk selbst ein.', en: 'Without Neo pre-installed. You install your own drive.' } }
} as const;
export type StorageId = keyof typeof STORAGE;
export type ExtraStorageId = Exclude<StorageId, 'own'>;
/** The cheapest box with a drive, so with Neo on it. The home page shows it as the starting price. */
export const BOX_FROM = HARDWARE.zimablade8.price + STORAGE.sata1.price;

export const SHIPPING_CHF15 = 1500;
export const FLASH_PRICE = 8900;
export const RESTORE_PRICE = 4900;
export const LLM_BUDGET = 500;

export interface Plan {
	service: ServiceId;
	price: number;
	interval: Interval;
	name: Text;
	quotaGb?: number;
}
export const PLANS = {
	'streamproxy-year': { service: 'streamproxy', price: 3000, interval: 'year', name: { de: 'Öffentlicher Zugang', en: 'Public Access' } },
	'llm-month': { service: 'llm', price: 500, interval: 'month', name: { de: 'KI-Guthaben für Hermes', en: 'AI credit for Hermes' } },
	'vpn-year': { service: 'vpn', price: 6000, interval: 'year', name: { de: 'VPN, Jahresabo', en: 'VPN, yearly' } },
	'vpn-month': { service: 'vpn', price: 900, interval: 'month', name: { de: 'VPN, monatlich', en: 'VPN, monthly' } },
	'backup-250': { service: 'backup', price: 300, interval: 'month', quotaGb: 250, name: { de: 'Offsite-Backup 250 GB', en: 'Offsite backup 250 GB' } },
	'backup-500': { service: 'backup', price: 500, interval: 'month', quotaGb: 500, name: { de: 'Offsite-Backup 500 GB', en: 'Offsite backup 500 GB' } },
	'backup-1000': { service: 'backup', price: 1000, interval: 'month', quotaGb: 1000, name: { de: 'Offsite-Backup 1 TB', en: 'Offsite backup 1 TB' } },
	'backup-2000': { service: 'backup', price: 1900, interval: 'month', quotaGb: 2000, name: { de: 'Offsite-Backup 2 TB', en: 'Offsite backup 2 TB' } },
	'mail-month': { service: 'mail', price: 400, interval: 'month', name: { de: 'Managed Mail, monatlich', en: 'Managed mail, monthly' } },
	'mail-year': { service: 'mail', price: 3600, interval: 'year', name: { de: 'Managed Mail, Jahresabo', en: 'Managed mail, yearly' } }
} as const satisfies Record<string, Plan>;
export type PlanId = keyof typeof PLANS;
export const plan = (id: PlanId): Plan => PLANS[id];
export const SERVICE_ORDER: ServiceId[] = ['streamproxy', 'llm', 'vpn', 'backup', 'mail'];

/** Yearly retail price and our cost estimate per TLD, in Rappen. */
export const TLDS: Record<string, { price: number; cost: number }> = {
	ch: { price: 1500, cost: 900 },
	li: { price: 1500, cost: 900 },
	com: { price: 1900, cost: 1300 },
	net: { price: 2100, cost: 1500 },
	org: { price: 1900, cost: 1300 },
	eu: { price: 1500, cost: 900 },
	de: { price: 1500, cost: 900 },
	at: { price: 1900, cost: 1300 },
	fr: { price: 1900, cost: 1300 },
	io: { price: 6500, cost: 5000 },
	dev: { price: 2200, cost: 1500 },
	app: { price: 2500, cost: 1800 },
	cloud: { price: 3200, cost: 2300 },
	site: { price: 3900, cost: 2900 },
	me: { price: 2900, cost: 2100 },
	xyz: { price: 1900, cost: 1300 },
	co: { price: 4200, cost: 3200 },
	info: { price: 2900, cost: 2100 },
	online: { price: 4200, cost: 3200 },
	family: { price: 3900, cost: 2900 },
	swiss: { price: 15900, cost: 12500 }
};
export const POPULAR_TLDS = ['ch', 'com', 'li', 'net', 'org', 'eu', 'de', 'io', 'dev', 'app', 'cloud', 'site', 'me', 'xyz', 'swiss', 'at', 'fr', 'co'];

const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const DOMAIN_RE = new RegExp(`^${LABEL}\\.[a-z]{2,24}$`);
/** Lower-cased "name.tld", or null when it is not a registrable name. */
export function normalizeDomain(input: string): string | null {
	const d = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '');
	return DOMAIN_RE.test(d) ? d : null;
}
export const tldOf = (domain: string) => domain.slice(domain.indexOf('.') + 1);
export const domainPrice = (domain: string): number | null => TLDS[tldOf(domain)]?.price ?? null;

/** Any host name with at least two labels. */
export function normalizeHost(input: string): string | null {
	const d = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '');
	return new RegExp(`^(${LABEL}\\.)+[a-z]{2,24}$`).test(d) && d.length <= 253 ? d : null;
}
/** A domain the buyer brings along: as typed or pasted, without a leading "www.". */
export const normalizeOwnDomain = (input: string): string | null => normalizeHost(input)?.replace(/^www\.(?=[^.]+\.)/, '') ?? null;
