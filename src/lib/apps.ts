import type { Text } from '#lib/catalog.ts';
import rawServices from '#lib/generated/neo-services.json';

interface RawNeoService {
	id: string;
	category: string;
	tagline: string;
	description: string;
	replaces: string[];
	projectUrl: string | null;
	githubUrl: string | null;
	rank: number | null;
	license: { spdx: string; url: string; openSource: boolean; note: string } | null;
	icon: string;
}

export interface NeoService {
	id: string;
	name: string;
	/** Path under static/, extracted from inputs.neo at build time. */
	icon: string;
	category: string;
	tagline: string;
	description: string;
	replaces: string[];
	url: string;
	licence: string;
	licenceUrl: string;
	openSource: boolean;
	licenseNote: string;
}

const BRAND_NAMES: Record<string, string> = {
	activepieces: 'Activepieces',
	'backup-store': 'Backup Store',
	bentopdf: 'BentoPDF',
	'beszel-agent': 'Beszel Agent',
	changedetection: 'changedetection.io',
	'cluster-hub': 'Cluster Hub',
	'cluster-node': 'Cluster Node',
	collabora: 'Collabora Online',
	convertx: 'ConvertX',
	'docker-updater': 'Docker Updater',
	filebrowser: 'Filebrowser',
	homeassistant: 'Home Assistant',
	'ical-sync': 'iCal Sync',
	'immich-drop': 'Immich Drop',
	isponsorblocktv: 'iSponsorBlockTV',
	'monitoring-agent': 'Monitoring Agent',
	neo: 'Neo',
	netbird: 'NetBird',
	'netbird-server': 'NetBird Server',
	nextcloud: 'Nextcloud',
	ntp: 'NTP',
	paperless: 'Paperless-ngx',
	pihole: 'Pi-hole',
	rustical: 'RustiCal',
	searxng: 'SearXNG',
	'stirling-pdf': 'Stirling-PDF',
	streamproxy: 'Streamproxy',
	swag: 'SWAG',
	'system-updater': 'System Updater',
	tinyauth: 'Tinyauth',
	vaultwarden: 'Vaultwarden',
	vpn: 'VPN (Gluetun)'
};

function displayName(id: string): string {
	if (BRAND_NAMES[id]) return BRAND_NAMES[id];
	return id
		.split('-')
		.map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
		.join(' ');
}

const NEO_REPO = 'https://github.com/madebydamo/neo';
const NEO_LICENCE = 'https://github.com/madebydamo/neo/blob/master/LICENSE';

/** Every active built-in service extracted directly from inputs.neo. */
export const NEO_SERVICES: readonly NeoService[] = (rawServices as RawNeoService[]).map((s) => ({
	id: s.id,
	name: displayName(s.id),
	icon: s.icon,
	category: s.category || 'Other',
	tagline: s.tagline,
	description: s.description,
	replaces: s.replaces ?? [],
	url: s.projectUrl || s.githubUrl || NEO_REPO,
	licence: s.license?.spdx || 'MIT',
	licenceUrl: s.license?.url || NEO_LICENCE,
	openSource: s.license ? s.license.openSource !== false : true,
	licenseNote: s.license?.note || ''
}));

export const NEO_SERVICE_BY_ID = Object.fromEntries(NEO_SERVICES.map((s) => [s.id, s])) as Record<string, NeoService>;

const PREFERRED_ORDER = ['Media', 'Files', 'Utilities', 'AI', 'Security', 'Network', 'Monitoring', 'Core', 'Other'];
const presentCats = [...new Set(NEO_SERVICES.map((s) => s.category))];
export const APP_CATEGORIES: readonly string[] = [
	...PREFERRED_ORDER.filter((c) => presentCats.includes(c)),
	...presentCats.filter((c) => !PREFERRED_ORDER.includes(c)).sort()
];

export interface App { name: string; icon: string; url: string; licence: string; licenceUrl: string }
const pick = (id: string): App => {
	const s = NEO_SERVICE_BY_ID[id];
	if (s) return { name: s.name, icon: s.icon, url: s.url, licence: s.licence, licenceUrl: s.licenceUrl };
	return { name: displayName(id), icon: '/images/neo-logo.svg', url: NEO_REPO, licence: 'MIT', licenceUrl: NEO_LICENCE };
};

// Highlighted Neo services shown on the home page.
export const APPS = {
	immich: pick('immich'),
	nextcloud: pick('nextcloud'),
	syncthing: pick('syncthing'),
	rustical: pick('rustical'),
	calino: pick('calino'),
	vikunja: pick('vikunja'),
	homeassistant: pick('homeassistant'),
	paperless: pick('paperless'),
	mealie: pick('mealie'),
	vaultwarden: pick('vaultwarden'),
	searxng: pick('searxng'),
	hermes: pick('hermes'),
	pihole: pick('pihole')
} as const satisfies Record<string, App>;
export type AppId = keyof typeof APPS;

/** What people do with the apps on the home page. `instead` follows the "Instead of" line in Neo. */
export const USES: { apps: AppId[]; title: Text; text: Text; instead: Text }[] = [
	{
		apps: ['immich'],
		title: { de: 'Alle Familienfotos, sicher zuhause', en: 'Every family photo, safe at home' },
		text: { de: 'Jedes Foto von euren Handys wird automatisch gesichert. Du findest es nach Gesicht oder Ort wieder.', en: 'Every photo from your family’s phones is backed up automatically. Find it again by face or place.' },
		instead: { de: 'Google Fotos, iCloud-Fotos', en: 'Google Photos, iCloud Photos' }
	},
	{
		apps: ['vaultwarden'],
		title: { de: 'Passwörter für die ganze Familie', en: 'Passwords for the whole family' },
		text: { de: 'Gemeinsame Passwörter auf jedem Handy und in jedem Browser, ganz ohne Cloud-Abo.', en: 'Shared passwords on every phone and in every browser, with no cloud subscription.' },
		instead: { de: '1Password, LastPass', en: '1Password, LastPass' }
	},
	{
		apps: ['paperless'],
		title: { de: 'Nie mehr Papier suchen', en: 'Never hunt for paper again' },
		text: { de: 'Fotografiere Briefe, Rechnungen und Garantiescheine. Dank Texterkennung (OCR) findest du jedes Dokument in Sekunden.', en: 'Photograph letters, bills and warranty slips. Text recognition (OCR) finds any document in seconds.' },
		instead: { de: 'den Ordner im Regal', en: 'the binder on the shelf' }
	},
	{
		apps: ['rustical', 'calino'],
		title: { de: 'Ein Kalender für alle', en: 'One calendar for everyone' },
		text: { de: 'Termine, Aufgaben und Kontakte teilen. Synchron auf iPhone, Android, Mac und in Thunderbird.', en: 'Share events, tasks and contacts. In sync on iPhone, Android, Mac and Thunderbird.' },
		instead: { de: 'Google Kalender, iCloud-Kalender', en: 'Google Calendar, iCloud Calendar' }
	},
	{
		apps: ['hermes'],
		title: { de: 'Dein eigener KI-Assistent', en: 'Your own AI assistant' },
		text: { de: 'Frag ihn auf Telegram oder im Browser. Er kennt deinen Server, beantwortet Fragen und hilft bei Updates.', en: 'Ask it on Telegram or in your browser. It knows your server, answers questions and helps with updates.' },
		instead: { de: 'ChatGPT', en: 'ChatGPT' }
	},
	{
		apps: ['homeassistant'],
		title: { de: 'Licht, Heizung und Sensoren', en: 'Lights, heating and sensors' },
		text: { de: 'Dein Smart Home läuft lokal, ohne die Clouds der Hersteller. Auch wenn das Internet ausfällt.', en: 'Your smart home runs locally, without vendor clouds. Even when the internet is down.' },
		instead: { de: 'Google Home, Amazon Alexa', en: 'Google Home, Amazon Alexa' }
	},
	{
		apps: ['nextcloud', 'syncthing'],
		title: { de: 'Deine Dateien, überall dabei', en: 'Your files, wherever you are' },
		text: { de: 'Private Dateien, Notizen und Ordner, immer gleich auf Laptop und Handy.', en: 'Private files, notes and folders, always the same on laptop and phone.' },
		instead: { de: 'Google Drive, Dropbox', en: 'Google Drive, Dropbox' }
	},
	{
		apps: ['searxng', 'pihole'],
		title: { de: 'Privat suchen, weniger Werbung', en: 'Private search, fewer ads' },
		text: { de: 'Eine Websuche, die dich nicht verfolgt. Dazu ein Werbeblocker für alle Geräte in deinem WLAN.', en: 'A web search that does not track you. Plus an ad blocker for every device on your home Wi-Fi.' },
		instead: { de: 'die Google-Suche', en: 'Google Search' }
	},
	{
		apps: ['mealie', 'vikunja'],
		title: { de: 'Was gibt es heute zum Znacht?', en: 'What is for dinner tonight?' },
		text: { de: 'Sammelt eure Rezepte, plant die Woche und teilt To-do-Listen.', en: 'Collect family recipes, plan the week and share to-do lists.' },
		instead: { de: 'Todoist und den Zettel am Kühlschrank', en: 'Todoist and the note on the fridge' }
	}
];
