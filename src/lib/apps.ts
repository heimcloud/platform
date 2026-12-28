import type { Text } from '#lib/catalog.ts';

export interface App { name: string; icon: string; url: string; licence: string; licenceUrl: string }
// Neo services shown on the home page. Licences checked at each project's repository, December 2026.
export const APPS = {
	immich: { name: 'Immich', icon: 'immich.svg', url: 'https://immich.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/immich-app/immich/blob/main/LICENSE' },
	nextcloud: { name: 'Nextcloud', icon: 'nextcloud.svg', url: 'https://nextcloud.com', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/nextcloud/server/blob/master/COPYING' },
	syncthing: { name: 'Syncthing', icon: 'syncthing.svg', url: 'https://syncthing.net', licence: 'MPL-2.0', licenceUrl: 'https://github.com/syncthing/syncthing/blob/main/LICENSE' },
	rustical: { name: 'RustiCal', icon: 'rustical.svg', url: 'https://github.com/lennart-k/rustical', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/lennart-k/rustical/blob/main/LICENSE' },
	calino: { name: 'Calino', icon: 'calino.svg', url: 'https://github.com/Ivan-Malinovski/calino', licence: 'MIT', licenceUrl: 'https://github.com/Ivan-Malinovski/calino/blob/main/LICENSE' },
	vikunja: { name: 'Vikunja', icon: 'vikunja.svg', url: 'https://vikunja.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/go-vikunja/vikunja/blob/main/LICENSE' },
	homeassistant: { name: 'Home Assistant', icon: 'homeassistant.svg', url: 'https://www.home-assistant.io', licence: 'Apache-2.0', licenceUrl: 'https://github.com/home-assistant/core/blob/dev/LICENSE.md' },
	paperless: { name: 'Paperless-ngx', icon: 'paperless.svg', url: 'https://docs.paperless-ngx.com', licence: 'GPL-3.0', licenceUrl: 'https://github.com/paperless-ngx/paperless-ngx/blob/dev/LICENSE' },
	mealie: { name: 'Mealie', icon: 'mealie.svg', url: 'https://mealie.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/mealie-recipes/mealie/blob/mealie-next/LICENSE' },
	vaultwarden: { name: 'Vaultwarden', icon: 'vaultwarden.svg', url: 'https://github.com/dani-garcia/vaultwarden', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/dani-garcia/vaultwarden/blob/main/LICENSE.txt' },
	searxng: { name: 'SearXNG', icon: 'searxng.svg', url: 'https://docs.searxng.org', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/searxng/searxng/blob/master/LICENSE' },
	hermes: { name: 'Hermes', icon: 'hermes.png', url: 'https://github.com/NousResearch/hermes-agent', licence: 'MIT', licenceUrl: 'https://github.com/NousResearch/hermes-agent/blob/main/LICENSE' },
	pihole: { name: 'Pi-hole', icon: 'pihole.svg', url: 'https://pi-hole.net', licence: 'EUPL-1.2', licenceUrl: 'https://github.com/pi-hole/pi-hole/blob/master/LICENSE' }
} as const satisfies Record<string, App>;
export type AppId = keyof typeof APPS;

/** What people do with the apps. `instead` follows the "Instead of" line in Neo. */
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
