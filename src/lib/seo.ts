import { NEO_SERVICES } from '#lib/apps.ts';
import { FLASH_PRICE, HARDWARE, PLANS, RESTORE_PRICE, STORAGE, TLDS, type HardwareId, type Lang } from '#lib/catalog.ts';
import { SHOTS } from '#lib/shots.ts';

const chfNum = (rappen: number) => (rappen / 100).toFixed(2);
const CH_LI = [
	{ '@type': 'Country', name: 'Switzerland' },
	{ '@type': 'Country', name: 'Liechtenstein' }
];

/** Serializes JSON-LD safely for embedding inside a <script> tag. */
export const safeJsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');

export function orgSchema(siteUrl: string, email: string) {
	return {
		'@context': 'https://schema.org',
		'@type': ['Organization', 'NGO'],
		'@id': `${siteUrl}/#organization`,
		name: 'Heimcloud',
		alternateName: 'Verein Heimcloud',
		url: siteUrl,
		logo: { '@type': 'ImageObject', url: `${siteUrl}/icon-512.png`, width: 512, height: 512 },
		email,
		description: 'Schweizer Verein nach Art. 60 ff. ZGB für einfaches Self-Hosting mit Neo: fertige Boxen, Einsende-Service und Club-Dienste.',
		areaServed: CH_LI,
		sameAs: ['https://github.com/heimcloud', 'https://github.com/madebydamo/neo']
	};
}

export function websiteSchema(siteUrl: string, lang: Lang) {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		'@id': `${siteUrl}/#website`,
		name: 'Heimcloud',
		url: siteUrl,
		inLanguage: lang === 'de' ? 'de-CH' : 'en',
		publisher: { '@id': `${siteUrl}/#organization` },
		potentialAction: {
			'@type': 'SearchAction',
			target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/apps?q={search_term_string}` },
			'query-input': 'required name=search_term_string'
		}
	};
}

export function breadcrumbsSchema(siteUrl: string, trail: { name: string; path: string }[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: trail.map((item, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: item.name,
			item: `${siteUrl}${item.path}`
		}))
	};
}

export function homeFaqSchema(lang: Lang) {
	const qa = lang === 'de'
		? [
			{
				q: 'Was ist Heimcloud?',
				a: 'Heimcloud ist ein nicht gewinnorientierter Schweizer Verein nach Art. 60 ff. ZGB. Wir machen Self-Hosting mit dem freien Open-Source-Projekt Neo einfach: mit fertigen Boxen ab CHF 308.00, einem Einsende-Service für eigene Mini-PCs und optionalen Club-Diensten.'
			},
			{
				q: 'Werde ich durch Club-Dienste automatisch Vereinsmitglied?',
				a: 'Ja. Wenn du Club-Dienste bei Heimcloud nutzt, wirst du automatisch ordentliches Vereinsmitglied mit Stimmrecht an der Vereinsversammlung. Deine monatlichen und jährlichen Gebühren sind dein Vereinsmitgliederbeitrag — eine zusätzliche Grundgebühr gibt es nicht.'
			},
			{
				q: 'Welche Apps laufen auf Neo — und was, wenn meine Wunsch-App fehlt?',
				a: 'Neo enthält 55 fertige Dienste wie Immich (Fotos), Vaultwarden (Passwörter), Paperless-ngx (Dokumente), Nextcloud, Home Assistant, RustiCal und Pi-hole. Fehlt eine App, kann der eingebaute KI-Assistent Hermes praktisch jeden weiteren Dienst als Neo-Plugin erstellen und installieren.'
			},
			{
				q: 'Brauche ich eine feste öffentliche IP-Adresse für Neo?',
				a: 'Ja. Neo benötigt eine feste öffentliche IP-Adresse (über unseren Dienst «Öffentlicher Zugang» für CHF 30.00 pro Jahr, einen eigenen Mietserver oder Portfreigabe am Router). Der Datenverkehr wird erst auf deiner eigenen Box entschlüsselt.'
			},
			{
				q: 'Gehören mir Hardware, Daten und Domain — und kann ich meine Domain mitnehmen?',
				a: 'Ja. Box, Daten und Open-Source-Software gehören zu 100 % dir. Du kannst jeden Dienst jederzeit kündigen, Neo selbst weiterbetreiben und für deine Domain jederzeit einen Domain-Transfer (Auth-Code) anfordern.'
			},
			{
				q: 'Muss ich einen bezahlten Backup-Dienst buchen?',
				a: 'Nein. Wenn du zwei Neo-Boxen besitzt oder Freunde bzw. Familie ebenfalls Neo nutzen, könnt ihr mit dem eingebauten Dienst «Backup Store» verschlüsselte Backups kostenlos gegenseitig sichern.'
			}
		]
		: [
			{
				q: 'What is Heimcloud?',
				a: 'Heimcloud is a non-profit Swiss Verein (Art. 60 ff. ZGB) that makes self-hosting with the open-source Neo homeserver simple, offering ready-made hardware boxes from CHF 308.00, a mail-in installation service, and optional club services.'
			},
			{
				q: 'Do club services make me a voting member of the Verein?',
				a: 'Yes. Using Heimcloud club services automatically makes you a full member of the Verein with a voting right at the general assembly. Your monthly and yearly service fees are your membership contribution, with no extra base fee.'
			},
			{
				q: 'Which apps run on Neo — and what if an app is missing?',
				a: 'Neo includes 55 built-in services including Immich (photos), Vaultwarden (passwords), Paperless-ngx (documents), Nextcloud, Home Assistant, RustiCal and Pi-hole. If you need another app, the built-in Hermes AI assistant can create and install practically any service as a Neo plugin.'
			},
			{
				q: 'Do I need a fixed public IP address for Neo?',
				a: 'Yes. Neo requires a fixed public IP address (through Heimcloud Public Access at CHF 30.00/year, your own VPS, or router port forwarding). Traffic is only decrypted on your own box.'
			},
			{
				q: 'Do I own my hardware, data and domain — and can I transfer my domain?',
				a: 'Yes. Your box, data and open-source software are 100% yours. You can cancel any club service at any time, keep running Neo yourself, and request a domain transfer (auth code) at any time.'
			},
			{
				q: 'Do I have to pay for offsite backups?',
				a: 'No. If you own two Neo boxes or have friends or family running Neo, you can back up encrypted copies to each other for free using Neo’s built-in Backup Store service.'
			}
		];
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: qa.map(({ q, a }) => ({
			'@type': 'Question',
			name: q,
			acceptedAnswer: { '@type': 'Answer', text: a }
		}))
	};
}

export function hardwareSchema(siteUrl: string, lang: Lang) {
	const items = (Object.keys(HARDWARE) as HardwareId[]).map((id, i) => {
		const h = HARDWARE[id];
		const readyPrice = h.price + STORAGE[h.defaultStorage].price;
		return {
			'@type': 'ListItem',
			position: i + 1,
			item: {
				'@type': 'Product',
				name: h.name[lang],
				description: `${h.fit[lang]} ${h.specs[lang].join(' · ')}.`,
				image: `${siteUrl}${SHOTS[h.photo].src}`,
				sku: `hw-${id}`,
				brand: { '@type': 'Brand', name: id === 'minipc' ? 'Heimcloud' : 'ZimaBlade' },
				offers: {
					'@type': 'AggregateOffer',
					priceCurrency: 'CHF',
					lowPrice: chfNum(h.price),
					highPrice: chfNum(readyPrice),
					availability: 'https://schema.org/InStock',
					seller: { '@id': `${siteUrl}/#organization` },
					areaServed: CH_LI
				}
			}
		};
	});
	return { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items };
}

export function flashServiceSchema(siteUrl: string, lang: Lang) {
	return {
		'@context': 'https://schema.org',
		'@type': 'Service',
		name: lang === 'de' ? 'Einsende-Service: Neo auf deinem Mini-PC installieren' : 'Mail-in service: Neo installation on your mini PC',
		description: lang === 'de'
			? 'Wir installieren Neo auf deinem x86-64-Mini-PC, richten optional dein bestehendes Backup ein, testen alles und schicken das Gerät versichert mit PostPac Priority zurück.'
			: 'We install Neo on your x86-64 mini PC, optionally restore your existing backup, test everything and return it insured with PostPac Priority.',
		provider: { '@id': `${siteUrl}/#organization` },
		areaServed: CH_LI,
		offers: [
			{
				'@type': 'Offer',
				name: lang === 'de' ? 'Neo-Installation inkl. Rückversand' : 'Neo installation incl. insured return shipping',
				price: chfNum(FLASH_PRICE),
				priceCurrency: 'CHF'
			},
			{
				'@type': 'Offer',
				name: lang === 'de' ? 'Optional: Bestehendes Neo-Backup wiederherstellen' : 'Optional: Restore an existing Neo backup',
				price: chfNum(RESTORE_PRICE),
				priceCurrency: 'CHF'
			}
		]
	};
}

export function clubSchema(siteUrl: string, lang: Lang) {
	const offers = [
		...Object.entries(PLANS).map(([id, p]) => ({
			'@type': 'Offer',
			sku: id,
			name: p.name[lang],
			price: chfNum(p.price),
			priceCurrency: 'CHF',
			priceSpecification: {
				'@type': 'UnitPriceSpecification',
				price: chfNum(p.price),
				priceCurrency: 'CHF',
				unitCode: p.interval === 'year' ? 'ANN' : 'MON'
			}
		})),
		{
			'@type': 'Offer',
			sku: 'domain-ch',
			name: lang === 'de' ? 'Domain .ch (1 Jahr, inkl. DNS & Transfer-Recht)' : 'Domain .ch (1 year, incl. DNS & transfer right)',
			price: chfNum(TLDS.ch.price),
			priceCurrency: 'CHF'
		}
	];
	return {
		'@context': 'https://schema.org',
		'@type': 'Service',
		name: lang === 'de' ? 'Heimcloud Club-Dienste & Vereinsmitgliedschaft' : 'Heimcloud Club services & Verein membership',
		description: lang === 'de'
			? 'Öffentlicher Zugang (feste öffentliche IP), KI-Guthaben für Hermes, VPN, verschlüsseltes Offsite-Backup, Managed Mail und Domains für Neo. Mit Club-Diensten wirst du automatisch Vereinsmitglied mit Stimmrecht.'
			: 'Public Access (fixed public IP), Hermes AI credit, VPN, encrypted offsite backup, managed mail and domains for Neo. Booking club services automatically grants voting membership in the Swiss Verein.',
		provider: { '@id': `${siteUrl}/#organization` },
		areaServed: CH_LI,
		hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Heimcloud Club', itemListElement: offers }
	};
}

export function appsSchema(siteUrl: string, lang: Lang) {
	return {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: lang === 'de' ? 'Alle Apps und Dienste in Neo' : 'All apps and services in Neo',
		url: `${siteUrl}/apps`,
		mainEntity: {
			'@type': 'ItemList',
			numberOfItems: NEO_SERVICES.length,
			itemListElement: NEO_SERVICES.map((s, i) => ({
				'@type': 'ListItem',
				position: i + 1,
				item: {
					'@type': 'SoftwareApplication',
					name: s.name,
					description: s.tagline[lang],
					url: s.url,
					applicationCategory: s.cat,
					operatingSystem: 'NixOS / Linux',
					license: s.licenceUrl,
					offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' }
				}
			}))
		}
	};
}
