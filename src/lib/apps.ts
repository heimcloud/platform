import type { Text } from '#lib/catalog.ts';

export interface App { name: string; icon: string; instead: Text; url: string; licence: string; licenceUrl: string }
// Neo services shown on the home page. `instead` follows the "Instead of" line in Neo.
// Licences checked at each project's repository, December 2026.
export const APP_GROUPS: { title: Text; apps: App[] }[] = [
	{
		title: { de: 'Fotos und Dateien', en: 'Photos and files' },
		apps: [
			{ name: 'Immich', icon: 'immich.svg', instead: { de: 'statt Google Fotos', en: 'instead of Google Photos' }, url: 'https://immich.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/immich-app/immich/blob/main/LICENSE' },
			{ name: 'Nextcloud', icon: 'nextcloud.svg', instead: { de: 'statt Google Drive', en: 'instead of Google Drive' }, url: 'https://nextcloud.com', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/nextcloud/server/blob/master/COPYING' },
			{ name: 'Syncthing', icon: 'syncthing.svg', instead: { de: 'statt Dropbox', en: 'instead of Dropbox' }, url: 'https://syncthing.net', licence: 'MPL-2.0', licenceUrl: 'https://github.com/syncthing/syncthing/blob/main/LICENSE' }
		]
	},
	{
		title: { de: 'Termine und Aufgaben', en: 'Dates and to-dos' },
		apps: [
			{ name: 'RustiCal', icon: 'rustical.svg', instead: { de: 'statt Google Kalender', en: 'instead of Google Calendar' }, url: 'https://github.com/lennart-k/rustical', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/lennart-k/rustical/blob/main/LICENSE' },
			{ name: 'Calino', icon: 'calino.svg', instead: { de: 'statt Outlook-Kalender', en: 'instead of Outlook Calendar' }, url: 'https://github.com/Ivan-Malinovski/calino', licence: 'MIT', licenceUrl: 'https://github.com/Ivan-Malinovski/calino/blob/main/LICENSE' },
			{ name: 'Vikunja', icon: 'vikunja.svg', instead: { de: 'statt Todoist', en: 'instead of Todoist' }, url: 'https://vikunja.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/go-vikunja/vikunja/blob/main/LICENSE' }
		]
	},
	{
		title: { de: 'Haus und Papier', en: 'House and paperwork' },
		apps: [
			{ name: 'Home Assistant', icon: 'homeassistant.svg', instead: { de: 'statt Google Home', en: 'instead of Google Home' }, url: 'https://www.home-assistant.io', licence: 'Apache-2.0', licenceUrl: 'https://github.com/home-assistant/core/blob/dev/LICENSE.md' },
			{ name: 'Paperless', icon: 'paperless.svg', instead: { de: 'statt Aktenschrank', en: 'instead of a filing cabinet' }, url: 'https://docs.paperless-ngx.com', licence: 'GPL-3.0', licenceUrl: 'https://github.com/paperless-ngx/paperless-ngx/blob/dev/LICENSE' },
			{ name: 'Mealie', icon: 'mealie.svg', instead: { de: 'statt Rezeptordner', en: 'instead of a recipe binder' }, url: 'https://mealie.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/mealie-recipes/mealie/blob/mealie-next/LICENSE' }
		]
	},
	{
		title: { de: 'Passwörter, Suche, KI', en: 'Passwords, search, AI' },
		apps: [
			{ name: 'Vaultwarden', icon: 'vaultwarden.svg', instead: { de: 'statt 1Password', en: 'instead of 1Password' }, url: 'https://github.com/dani-garcia/vaultwarden', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/dani-garcia/vaultwarden/blob/main/LICENSE.txt' },
			{ name: 'SearXNG', icon: 'searxng.svg', instead: { de: 'statt Google-Suche', en: 'instead of Google Search' }, url: 'https://docs.searxng.org', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/searxng/searxng/blob/master/LICENSE' },
			{ name: 'Hermes', icon: 'hermes.png', instead: { de: 'statt ChatGPT', en: 'instead of ChatGPT' }, url: 'https://github.com/NousResearch/hermes-agent', licence: 'MIT', licenceUrl: 'https://github.com/NousResearch/hermes-agent/blob/main/LICENSE' }
		]
	}
];
