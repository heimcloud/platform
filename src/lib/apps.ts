import type { Text } from '#lib/catalog.ts';

export type AppCategory = 'media' | 'files' | 'productivity' | 'web' | 'ai_dev' | 'security' | 'network' | 'system';

export const APP_CATEGORIES: AppCategory[] = ['media', 'files', 'productivity', 'web', 'ai_dev', 'security', 'network', 'system'];

export interface NeoService {
	id: string;
	name: string;
	/** Path under static/, e.g. /images/icons/immich.svg. */
	icon: string;
	cat: AppCategory;
	tagline: Text;
	replaces?: Text;
	url: string;
	licence: string;
	licenceUrl: string;
	openSource: boolean;
}

/**
 * Every built-in service in Neo (github:madebydamo/neo, nix/services/).
 * Licences and openSource flags match each service's option.nix.
 */
export const NEO_SERVICES: readonly NeoService[] = [
	// Photos & Media
	{
		id: 'immich', name: 'Immich', icon: '/images/icons/immich.svg', cat: 'media',
		tagline: { de: 'Deine eigene Foto- und Video-Cloud mit automatischer Handy-Sicherung und Gesichtserkennung.', en: 'Your own photo and video cloud with automatic phone backup and face search.' },
		replaces: { de: 'Google Fotos, iCloud-Fotos', en: 'Google Photos, iCloud Photos' },
		url: 'https://immich.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/immich-app/immich/blob/main/LICENSE', openSource: true
	},
	{
		id: 'immich-drop', name: 'Immich Drop', icon: '/images/icons/immich-drop.svg', cat: 'media',
		tagline: { de: 'Lässt Gäste über einen einfachen Link Fotos direkt in dein Immich hochladen.', en: 'Lets guests upload photos straight into your Immich using a simple link.' },
		url: 'https://github.com/Nasogaa/immich-drop', licence: 'MIT', licenceUrl: 'https://github.com/Nasogaa/immich-drop/blob/main/LICENSE', openSource: true
	},
	{
		id: 'isponsorblocktv', name: 'iSponsorBlockTV', icon: '/images/icons/isponsorblocktv.png', cat: 'media',
		tagline: { de: 'Überspringt Sponsor-Blöcke in YouTube-Videos direkt auf deinem Fernseher.', en: 'Skips sponsor segments in YouTube videos directly on your TV.' },
		url: 'https://github.com/dmunozv04/iSponsorBlockTV', licence: 'GPL-3.0', licenceUrl: 'https://github.com/dmunozv04/iSponsorBlockTV/blob/main/LICENSE.md', openSource: true
	},

	// Files & Documents
	{
		id: 'nextcloud', name: 'Nextcloud', icon: '/images/icons/nextcloud.svg', cat: 'files',
		tagline: { de: 'Deine eigene Cloud für Dateien, Dokumente, Kalender und Kontakte.', en: 'Your own cloud for files, documents, calendars and contacts.' },
		replaces: { de: 'Google Drive, Dropbox, OneDrive', en: 'Google Drive, Dropbox, OneDrive' },
		url: 'https://nextcloud.com', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/nextcloud/server/blob/master/COPYING', openSource: true
	},
	{
		id: 'collabora', name: 'Collabora Online', icon: '/images/icons/collabora.svg', cat: 'files',
		tagline: { de: 'Texte, Tabellen und Präsentationen gemeinsam im Browser in Nextcloud bearbeiten.', en: 'Edit documents, spreadsheets and presentations together in Nextcloud.' },
		replaces: { de: 'Google Docs, Microsoft 365', en: 'Google Docs, Microsoft 365' },
		url: 'https://www.collaboraonline.com', licence: 'MPL-2.0', licenceUrl: 'https://github.com/CollaboraOnline/online/blob/main/COPYING', openSource: true
	},
	{
		id: 'paperless', name: 'Paperless-ngx', icon: '/images/icons/paperless.svg', cat: 'files',
		tagline: { de: 'Briefe, Rechnungen und Belege scannen und dank Volltextsuche (OCR) in Sekunden wiederfinden.', en: 'Scan letters, bills and receipts and find any document in seconds with OCR.' },
		replaces: { de: 'den Bundesordner im Regal', en: 'the paper binder on the shelf' },
		url: 'https://docs.paperless-ngx.com', licence: 'GPL-3.0', licenceUrl: 'https://github.com/paperless-ngx/paperless-ngx/blob/dev/LICENSE', openSource: true
	},
	{
		id: 'syncthing', name: 'Syncthing', icon: '/images/icons/syncthing.svg', cat: 'files',
		tagline: { de: 'Hält Ordner direkt zwischen Laptop, Handy und Server synchron — ohne Cloud dazwischen.', en: 'Keeps folders in sync directly between laptop, phone and server with no cloud in between.' },
		replaces: { de: 'Dropbox, iCloud Drive', en: 'Dropbox, iCloud Drive' },
		url: 'https://syncthing.net', licence: 'MPL-2.0', licenceUrl: 'https://github.com/syncthing/syncthing/blob/main/LICENSE', openSource: true
	},
	{
		id: 'docmost', name: 'Docmost', icon: '/images/icons/docmost.png', cat: 'files',
		tagline: { de: 'Ein gemeinsames Wiki für Notizen, Anleitungen und Familienwissen.', en: 'A shared wiki for notes, guides and family knowledge.' },
		replaces: { de: 'Notion, Confluence', en: 'Notion, Confluence' },
		url: 'https://docmost.com', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/docmost/docmost/blob/main/LICENSE', openSource: false
	},
	{
		id: 'bentopdf', name: 'BentoPDF', icon: '/images/icons/bentopdf.svg', cat: 'files',
		tagline: { de: 'PDFs direkt im Browser bearbeiten, zusammenfügen, teilen und unterschreiben.', en: 'Edit, merge, split and sign PDFs directly in your browser.' },
		replaces: { de: 'Adobe Acrobat, Smallpdf', en: 'Adobe Acrobat, Smallpdf' },
		url: 'https://github.com/alam00000/bentopdf', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/alam00000/bentopdf/blob/main/LICENSE', openSource: true
	},
	{
		id: 'stirling-pdf', name: 'Stirling-PDF', icon: '/images/icons/stirling-pdf.svg', cat: 'files',
		tagline: { de: 'Umfassende PDF-Werkzeugkiste auf deinem eigenen Server, ohne Dateien hochzuladen.', en: 'All-in-one PDF toolbox on your own server without uploading files elsewhere.' },
		replaces: { de: 'iLovePDF, Smallpdf', en: 'iLovePDF, Smallpdf' },
		url: 'https://stirlingpdf.com', licence: 'MIT', licenceUrl: 'https://github.com/Stirling-Tools/Stirling-PDF/blob/main/LICENSE', openSource: false
	},
	{
		id: 'convertx', name: 'ConvertX', icon: '/images/icons/convertx.svg', cat: 'files',
		tagline: { de: 'Konvertiert Bilder, Videos, Audio und Dokumente lokal auf deiner Box.', en: 'Converts images, video, audio and documents locally on your box.' },
		replaces: { de: 'CloudConvert, Zamzar', en: 'CloudConvert, Zamzar' },
		url: 'https://github.com/C4illin/ConvertX', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/C4illin/ConvertX/blob/main/LICENSE', openSource: true
	},
	{
		id: 'filebrowser', name: 'Filebrowser', icon: '/images/icons/filebrowser.png', cat: 'files',
		tagline: { de: 'Dateien auf deinem Server direkt im Browser verwalten, hochladen und teilen.', en: 'Browse, upload and share files on your server right in the browser.' },
		url: 'https://filebrowser.org', licence: 'Apache-2.0', licenceUrl: 'https://github.com/filebrowser/filebrowser/blob/master/LICENSE', openSource: true
	},
	{
		id: 'dufs', name: 'Dufs', icon: '/images/icons/dufs.png', cat: 'files',
		tagline: { de: 'Leichtgewichtiger Dateiserver für schnelle Freigaben und WebDAV-Netzlaufwerke.', en: 'Lightweight file server for quick sharing and WebDAV network drives.' },
		url: 'https://github.com/sigoden/dufs', licence: 'MIT OR Apache-2.0', licenceUrl: 'https://github.com/sigoden/dufs/blob/main/LICENSE-APACHE', openSource: true
	},

	// Calendar, Tasks & Daily Life
	{
		id: 'rustical', name: 'RustiCal', icon: '/images/icons/rustical.svg', cat: 'productivity',
		tagline: { de: 'CalDAV- und CardDAV-Server für Kalender, Aufgaben und Kontakte auf allen Geräten.', en: 'CalDAV and CardDAV server for calendars, tasks and contacts across all devices.' },
		replaces: { de: 'Google Kalender, iCloud-Kalender', en: 'Google Calendar, iCloud Calendar' },
		url: 'https://github.com/lennart-k/rustical', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/lennart-k/rustical/blob/main/LICENSE', openSource: true
	},
	{
		id: 'calino', name: 'Calino', icon: '/images/icons/calino.svg', cat: 'productivity',
		tagline: { de: 'Moderne Weboberfläche für deine RustiCal-Kalender und Kontakte im Browser.', en: 'Modern web interface for your RustiCal calendars and contacts in the browser.' },
		replaces: { de: 'Google Kalender Web', en: 'Google Calendar web' },
		url: 'https://github.com/Ivan-Malinovski/calino', licence: 'MIT', licenceUrl: 'https://github.com/Ivan-Malinovski/calino/blob/main/LICENSE', openSource: true
	},
	{
		id: 'ical-sync', name: 'iCal Sync', icon: '/images/icons/ical-sync.svg', cat: 'productivity',
		tagline: { de: 'Synchronisiert öffentliche Kalender wie Schulferien oder Feiertage in deinen Kalender.', en: 'Syncs public calendars such as school holidays or public holidays into your calendar.' },
		url: 'https://github.com/pimutils/vdirsyncer', licence: 'BSD-3-Clause', licenceUrl: 'https://github.com/pimutils/vdirsyncer/blob/main/LICENSE', openSource: true
	},
	{
		id: 'vikunja', name: 'Vikunja', icon: '/images/icons/vikunja.svg', cat: 'productivity',
		tagline: { de: 'Aufgabenlisten, Kanban-Boards und gemeinsame Projekte für Familie oder Verein.', en: 'To-do lists, Kanban boards and shared projects for family or teams.' },
		replaces: { de: 'Todoist, Trello', en: 'Todoist, Trello' },
		url: 'https://vikunja.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/go-vikunja/vikunja/blob/main/LICENSE', openSource: true
	},
	{
		id: 'mealie', name: 'Mealie', icon: '/images/icons/mealie.svg', cat: 'productivity',
		tagline: { de: 'Rezeptsammlung, Wochenpläne und Einkaufslisten für den ganzen Haushalt.', en: 'Recipe collection, meal plans and shopping lists for the whole household.' },
		replaces: { de: 'Rezept-Apps und Zettel am Kühlschrank', en: 'recipe apps and notes on the fridge' },
		url: 'https://mealie.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/mealie-recipes/mealie/blob/mealie-next/LICENSE', openSource: true
	},
	{
		id: 'karakeep', name: 'Karakeep', icon: '/images/icons/karakeep.svg', cat: 'productivity',
		tagline: { de: 'Lesezeichen, Notizen und Bilder speichern, durchsuchen und später lesen.', en: 'Save bookmarks, notes and pictures to search and read later.' },
		replaces: { de: 'Pocket, Raindrop, Instapaper', en: 'Pocket, Raindrop, Instapaper' },
		url: 'https://karakeep.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/karakeep-app/karakeep/blob/main/LICENSE', openSource: true
	},
	{
		id: 'homeassistant', name: 'Home Assistant', icon: '/images/icons/homeassistant.svg', cat: 'productivity',
		tagline: { de: 'Lokale Smart-Home-Zentrale für Licht, Heizung, Solar und Sensoren ohne Hersteller-Cloud.', en: 'Local smart home hub for lights, heating, solar and sensors without vendor clouds.' },
		replaces: { de: 'Google Home, Amazon Alexa', en: 'Google Home, Amazon Alexa' },
		url: 'https://www.home-assistant.io', licence: 'Apache-2.0', licenceUrl: 'https://github.com/home-assistant/core/blob/dev/LICENSE.md', openSource: true
	},
	{
		id: 'dawarich', name: 'Dawarich', icon: '/images/icons/dawarich.svg', cat: 'productivity',
		tagline: { de: 'Dein privater Standortverlauf und Reisetagebuch auf deiner eigenen Box.', en: 'Your private location history and travel log on your own box.' },
		replaces: { de: 'Google Timeline', en: 'Google Timeline' },
		url: 'https://dawarich.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/Freika/dawarich/blob/master/LICENSE', openSource: true
	},

	// Web & Tools
	{
		id: 'searxng', name: 'SearXNG', icon: '/images/icons/searxng.svg', cat: 'web',
		tagline: { de: 'Private Metasuchmaschine ohne Tracking und ohne Filterblase.', en: 'Private metasearch engine with no tracking and no filter bubble.' },
		replaces: { de: 'Google-Suche', en: 'Google Search' },
		url: 'https://docs.searxng.org', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/searxng/searxng/blob/master/LICENSE', openSource: true
	},
	{
		id: 'firefox', name: 'Firefox (Remote)', icon: '/images/icons/firefox.png', cat: 'web',
		tagline: { de: 'Ein isolierter Firefox-Browser, der auf deinem Server läuft — ideal zusammen mit VPN.', en: 'An isolated Firefox browser running on your server — great paired with VPN.' },
		url: 'https://www.mozilla.org/firefox/', licence: 'MPL-2.0', licenceUrl: 'https://www.mozilla.org/en-US/MPL/2.0/', openSource: true
	},
	{
		id: 'webtop', name: 'Webtop', icon: '/images/icons/webtop.png', cat: 'web',
		tagline: { de: 'Ein vollständiger Linux-Desktop, den du von überall direkt im Browser öffnest.', en: 'A full Linux desktop you open directly in your browser from anywhere.' },
		url: 'https://docs.linuxserver.io/images/docker-webtop/', licence: 'GPL-3.0', licenceUrl: 'https://github.com/linuxserver/docker-webtop/blob/master/LICENSE', openSource: true
	},
	{
		id: 'changedetection', name: 'changedetection.io', icon: '/images/icons/changedetection.svg', cat: 'web',
		tagline: { de: 'Überwacht Websites und benachrichtigt dich, sobald sich Preise oder Inhalte ändern.', en: 'Monitors websites and alerts you whenever prices or content change.' },
		url: 'https://changedetection.io', licence: 'Apache-2.0', licenceUrl: 'https://github.com/dgtlmoon/changedetection.io/blob/master/LICENSE', openSource: true
	},
	{
		id: 'pastebin', name: 'Pastebin', icon: '/images/icons/pastebin.png', cat: 'web',
		tagline: { de: 'Textausschnitte, Code oder kleine Dateien schnell per Link teilen.', en: 'Share text snippets, code or small files quickly with a link.' },
		replaces: { de: 'Pastebin.com, GitHub Gist', en: 'Pastebin.com, GitHub Gist' },
		url: 'https://github.com/wantguns/bin', licence: 'LGPL-3.0', licenceUrl: 'https://github.com/wantguns/bin/blob/master/copying', openSource: true
	},

	// AI, Automation & Dev
	{
		id: 'hermes', name: 'Hermes Agent', icon: '/images/icons/hermes.png', cat: 'ai_dev',
		tagline: { de: 'Dein KI-Assistent auf der Box: kennt deinen Server, hilft bei Apps, prüft Updates und erstellt Plugins.', en: 'Your AI assistant on the box: knows your server, helps with apps, checks updates and builds plugins.' },
		replaces: { de: 'ChatGPT Plus', en: 'ChatGPT Plus' },
		url: 'https://github.com/NousResearch/hermes-agent', licence: 'MIT', licenceUrl: 'https://github.com/NousResearch/hermes-agent/blob/main/LICENSE', openSource: true
	},
	{
		id: 'activepieces', name: 'Activepieces', icon: '/images/icons/activepieces.svg', cat: 'ai_dev',
		tagline: { de: 'Automatisiert Abläufe zwischen deinen Apps und Diensten per Baustein-Editor.', en: 'Automates workflows between your apps and services with a visual builder.' },
		replaces: { de: 'Zapier, Make', en: 'Zapier, Make' },
		url: 'https://www.activepieces.com', licence: 'MIT', licenceUrl: 'https://github.com/activepieces/activepieces/blob/main/LICENSE', openSource: false
	},
	{
		id: 'gitea', name: 'Gitea', icon: '/images/icons/gitea.svg', cat: 'ai_dev',
		tagline: { de: 'Dein eigener Git-Server für Code, Projekte und Server-Konfiguration.', en: 'Your own Git server for code, projects and server configuration.' },
		replaces: { de: 'GitHub, GitLab', en: 'GitHub, GitLab' },
		url: 'https://about.gitea.com', licence: 'MIT', licenceUrl: 'https://github.com/go-gitea/gitea/blob/main/LICENSE', openSource: true
	},
	{
		id: 'registry', name: 'Docker Registry', icon: '/images/icons/registry.svg', cat: 'ai_dev',
		tagline: { de: 'Speichert deine eigenen Container-Images privat auf deinem Server.', en: 'Stores your own container images privately on your server.' },
		replaces: { de: 'Docker Hub', en: 'Docker Hub' },
		url: 'https://distribution.github.io/distribution/', licence: 'Apache-2.0', licenceUrl: 'https://github.com/distribution/distribution/blob/main/LICENSE', openSource: true
	},

	// Passwords & Security
	{
		id: 'vaultwarden', name: 'Vaultwarden', icon: '/images/icons/vaultwarden.svg', cat: 'security',
		tagline: { de: 'Passwort-Manager für dich und deine Familie, kompatibel mit allen Bitwarden-Apps.', en: 'Password manager for you and your family, compatible with all Bitwarden apps.' },
		replaces: { de: '1Password, LastPass, Dashlane', en: '1Password, LastPass, Dashlane' },
		url: 'https://github.com/dani-garcia/vaultwarden', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/dani-garcia/vaultwarden/blob/main/LICENSE.txt', openSource: true
	},
	{
		id: 'tinyauth', name: 'Tinyauth', icon: '/images/icons/tinyauth.svg', cat: 'security',
		tagline: { de: 'Die einfache Anmeldeseite und Single-Sign-On (OIDC) vor all deinen Apps.', en: 'The simple login page and Single Sign-On (OIDC) in front of all your apps.' },
		url: 'https://tinyauth.app', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/tinyauthapp/tinyauth/blob/main/LICENSE', openSource: true
	},
	{
		id: 'authentik', name: 'Authentik', icon: '/images/icons/authentik.svg', cat: 'security',
		tagline: { de: 'Umfangreiche Benutzerverwaltung und Single-Sign-On für grössere Gruppen und Regeln.', en: 'Full identity provider and Single Sign-On for larger groups and custom rules.' },
		replaces: { de: 'Okta, Auth0', en: 'Okta, Auth0' },
		url: 'https://goauthentik.io', licence: 'MIT', licenceUrl: 'https://github.com/goauthentik/authentik/blob/main/LICENSE', openSource: false
	},
	{
		id: 'security', name: 'Security Scan (Trivy)', icon: '/images/icons/security.svg', cat: 'security',
		tagline: { de: 'Prüft deine installierten Container regelmässig auf bekannte Sicherheitslücken.', en: 'Regularly checks your installed containers for known security vulnerabilities.' },
		url: 'https://trivy.dev', licence: 'Apache-2.0', licenceUrl: 'https://github.com/aquasecurity/trivy/blob/main/LICENSE', openSource: true
	},

	// Network & Access
	{
		id: 'pihole', name: 'Pi-hole', icon: '/images/icons/pihole.svg', cat: 'network',
		tagline: { de: 'Blockiert Werbung und Tracker für alle Geräte in deinem Heimnetzwerk.', en: 'Blocks ads and trackers for every device on your home network.' },
		replaces: { de: 'NextDNS, AdGuard Cloud', en: 'NextDNS, AdGuard Cloud' },
		url: 'https://pi-hole.net', licence: 'EUPL-1.2', licenceUrl: 'https://github.com/pi-hole/pi-hole/blob/master/LICENSE', openSource: true
	},
	{
		id: 'swag', name: 'SWAG (Nginx + HTTPS)', icon: '/images/icons/swag.svg', cat: 'network',
		tagline: { de: 'Reverse Proxy mit automatischen Let’s-Encrypt-Zertifikaten für alle deine Apps.', en: 'Reverse proxy with automatic Let’s Encrypt HTTPS certificates for all your apps.' },
		url: 'https://github.com/linuxserver/docker-swag', licence: 'GPL-3.0', licenceUrl: 'https://github.com/linuxserver/docker-swag/blob/master/LICENSE', openSource: true
	},
	{
		id: 'vpn', name: 'VPN (Gluetun)', icon: '/images/icons/vpn.svg', cat: 'network',
		tagline: { de: 'Leitet ausgewählte Apps verschlüsselt über deinen VPN-Anbieter ins Internet.', en: 'Routes chosen apps through your VPN provider for extra privacy.' },
		url: 'https://github.com/qdm12/gluetun', licence: 'MIT', licenceUrl: 'https://github.com/passteque/gluetun/blob/master/LICENSE', openSource: true
	},
	{
		id: 'tailscale', name: 'Tailscale', icon: '/images/icons/tailscale.svg', cat: 'network',
		tagline: { de: 'Privates Mesh-VPN, um deine Box sicher von unterwegs zu erreichen.', en: 'Private mesh VPN to reach your box securely from anywhere.' },
		url: 'https://tailscale.com', licence: 'BSD-3-Clause', licenceUrl: 'https://github.com/tailscale/tailscale/blob/main/LICENSE', openSource: false
	},
	{
		id: 'netbird', name: 'NetBird', icon: '/images/icons/netbird.svg', cat: 'network',
		tagline: { de: 'Open-Source-WireGuard-Netzwerk für privaten Zugriff auf deine Box von unterwegs.', en: 'Open-source WireGuard network for private access to your box from anywhere.' },
		url: 'https://netbird.io', licence: 'BSD-3-Clause', licenceUrl: 'https://github.com/netbirdio/netbird/blob/main/LICENSE', openSource: true
	},
	{
		id: 'netbird-server', name: 'NetBird Server', icon: '/images/icons/netbird.svg', cat: 'network',
		tagline: { de: 'Eigener Koordinationsserver für dein privates NetBird-Netzwerk ohne Drittanbieter.', en: 'Self-hosted coordination server for your private NetBird network with no third party.' },
		url: 'https://netbird.io', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/netbirdio/netbird/blob/main/LICENSE', openSource: true
	},
	{
		id: 'rathole', name: 'Rathole', icon: '/images/icons/rathole.png', cat: 'network',
		tagline: { de: 'Sicherer Tunnel zum Zugangsserver — macht deine Box ohne Router-Portfreigabe erreichbar.', en: 'Secure tunnel to an edge server — makes your box reachable without router port forwarding.' },
		url: 'https://github.com/rathole-org/rathole', licence: 'Apache-2.0', licenceUrl: 'https://github.com/rathole-org/rathole/blob/main/LICENSE', openSource: true
	},
	{
		id: 'streamproxy', name: 'Streamproxy', icon: '/images/icons/streamproxy.svg', cat: 'network',
		tagline: { de: 'Edge-Weiterleitung für mehrere Neo-Server über eine gemeinsame öffentliche IP-Adresse.', en: 'Edge relay letting several Neo servers share a single public IP address.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'postfix', name: 'Postfix Relay', icon: '/images/icons/postfix.svg', cat: 'network',
		tagline: { de: 'Zentraler Mail-Versanddienst für Benachrichtigungen all deiner Apps.', en: 'Central outbound mail relay for notifications from all your apps.' },
		url: 'https://github.com/bokysan/docker-postfix', licence: 'MIT', licenceUrl: 'https://github.com/bokysan/docker-postfix/blob/master/LICENSE', openSource: true
	},
	{
		id: 'ntp', name: 'NTP (Chrony)', icon: '/images/icons/ntp.svg', cat: 'network',
		tagline: { de: 'Lokaler Zeitserver, der alle Uhren in deinem Heimnetzwerk genau hält.', en: 'Local time server that keeps every clock on your home network accurate.' },
		url: 'https://chrony-project.org', licence: 'GPL-2.0', licenceUrl: 'https://github.com/mlichvar/chrony/blob/master/COPYING', openSource: true
	},

	// Backups, Monitoring & System
	{
		id: 'backup', name: 'Backup (restic / ZFS)', icon: '/images/icons/backup.svg', cat: 'system',
		tagline: { de: 'Sichert deine Daten jede Nacht verschlüsselt auf eine externe Disk, rsync.net oder eine andere Neo-Box.', en: 'Backs up your data encrypted every night to an external drive, rsync.net or another Neo box.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'backup-store', name: 'Backup Store', icon: '/images/icons/backup-store.svg', cat: 'system',
		tagline: { de: 'Empfängt verschlüsselte Backups von einer zweiten Neo-Box — ideal für gegenseitige Backups unter Freunden.', en: 'Receives encrypted backups from another Neo box — ideal for mutual backups between friends.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'monitoring', name: 'Monitoring (Grafana, Prometheus, Loki)', icon: '/images/icons/monitoring.svg', cat: 'system',
		tagline: { de: 'Dashboards, Logs, Metriken und Alarme für alle deine Server und Apps.', en: 'Dashboards, logs, metrics and alerts for all your servers and apps.' },
		url: 'https://grafana.com', licence: 'AGPL-3.0-only', licenceUrl: 'https://github.com/grafana/grafana/blob/main/LICENSE', openSource: true
	},
	{
		id: 'monitoring-agent', name: 'Monitoring Agent (Alloy)', icon: '/images/icons/monitoring-agent.svg', cat: 'system',
		tagline: { de: 'Sendet Metriken und Logs dieser Box an dein Monitoring-Dashboard.', en: 'Sends metrics and logs from this box to your Monitoring dashboard.' },
		url: 'https://grafana.com/oss/alloy-opentelemetry-collector/', licence: 'Apache-2.0', licenceUrl: 'https://github.com/grafana/alloy/blob/main/LICENSE', openSource: true
	},
	{
		id: 'beszel', name: 'Beszel', icon: '/images/icons/beszel.svg', cat: 'system',
		tagline: { de: 'Leichtgewichtige Übersicht über CPU, RAM, Speicher und Temperatur deiner Server.', en: 'Lightweight overview of CPU, memory, disk and temperature across your servers.' },
		url: 'https://beszel.dev', licence: 'MIT', licenceUrl: 'https://github.com/henrygd/beszel/blob/main/LICENSE', openSource: true
	},
	{
		id: 'beszel-agent', name: 'Beszel Agent', icon: '/images/icons/beszel-agent.svg', cat: 'system',
		tagline: { de: 'Meldet Systemwerte dieses Servers an deinen Beszel-Hub.', en: 'Reports this server’s health metrics to your Beszel hub.' },
		url: 'https://beszel.dev', licence: 'MIT', licenceUrl: 'https://github.com/henrygd/beszel/blob/main/LICENSE', openSource: true
	},
	{
		id: 'neo', name: 'Neo Web-UI', icon: '/images/neo-logo.svg', cat: 'system',
		tagline: { de: 'Die zentrale Oberfläche deiner Box für Apps, Einstellungen, Anleitungen, Snapshots und Rollbacks.', en: 'Your box’s central web interface for apps, settings, guides, snapshots and rollbacks.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'docker-updater', name: 'App-Updater', icon: '/images/icons/docker-updater.svg', cat: 'system',
		tagline: { de: 'Hält deine installierten App-Container automatisch aktuell, mit Rollback bei Problemen.', en: 'Keeps your installed app containers up to date automatically, with rollback if anything breaks.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'system-updater', name: 'System-Updater', icon: '/images/icons/system-updater.svg', cat: 'system',
		tagline: { de: 'Installiert Neo- und NixOS-Updates automatisch und prüft danach alle Dienste.', en: 'Installs Neo and NixOS updates automatically and verifies every service afterwards.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'cluster-hub', name: 'Cluster Hub', icon: '/images/icons/cluster-hub.svg', cat: 'system',
		tagline: { de: 'Verbindet mehrere Neo-Maschinen zu einem gemeinsamen virtuellen Homeserver.', en: 'Combines several Neo machines into one shared virtual homeserver.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	},
	{
		id: 'cluster-node', name: 'Cluster Node', icon: '/images/icons/cluster-node.svg', cat: 'system',
		tagline: { de: 'Führt ausgewählte Apps eines Virtual-Neo-Clusters auf einer zweiten Maschine aus.', en: 'Runs chosen apps from your Virtual Neo cluster on a second machine.' },
		url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE', openSource: true
	}
];

export const NEO_SERVICE_BY_ID = Object.fromEntries(NEO_SERVICES.map((s) => [s.id, s])) as Record<string, NeoService>;

export interface App { name: string; icon: string; url: string; licence: string; licenceUrl: string }
const pick = (id: string): App => {
	const s = NEO_SERVICE_BY_ID[id];
	return { name: s.name, icon: s.icon.replace(/^\/images\/icons\//, ''), url: s.url, licence: s.licence, licenceUrl: s.licenceUrl };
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
