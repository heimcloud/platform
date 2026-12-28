import type { Text } from '#lib/catalog.ts';

export interface Credit { name: string; url: string; licence: string; licenceUrl: string; does: Text; we: Text }
// Licences checked at each project's repository, December 2026.
export const PROJECTS: Credit[] = [
	{ name: 'Neo', url: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE',
		does: { de: 'Die Heimserver-Software: Apps, HTTPS, Anmeldung, Updates und Backups in einer Weboberfläche.', en: 'The home server software: apps, HTTPS, login, updates and backups in one web interface.' },
		we: { de: 'Wir installieren es auf deiner Box und steuern ein Plugin bei. Neo läuft auch ganz ohne uns.', en: 'We install it on your box and add a plugin. Neo also runs entirely without us.' } },
	{ name: 'NixOS / nixpkgs', url: 'https://nixos.org', licence: 'MIT', licenceUrl: 'https://github.com/NixOS/nixpkgs/blob/master/COPYING',
		does: { de: 'Das Betriebssystem unter Neo. Jede Version lässt sich zurückrollen.', en: 'The operating system below Neo. Every version can be rolled back.' },
		we: { de: 'Unverändert. Auch dieser Shop läuft darauf.', en: 'Unchanged. This shop runs on it as well.' } },
	{ name: 'Rathole', url: 'https://github.com/rathole-org/rathole', licence: 'Apache-2.0', licenceUrl: 'https://github.com/rathole-org/rathole/blob/main/LICENSE',
		does: { de: 'Der Tunnel zwischen deiner Box und den Edge-Servern.', en: 'The tunnel between your box and the edge servers.' },
		we: { de: 'Wir betreiben die Edge-Server und vergeben die Zugänge.', en: 'We run the edge servers and hand out the credentials.' } },
	{ name: 'SWAG', url: 'https://github.com/linuxserver/docker-swag', licence: 'GPL-3.0', licenceUrl: 'https://github.com/linuxserver/docker-swag/blob/master/LICENSE',
		does: { de: 'Webserver und HTTPS-Zertifikate auf deiner Box, von LinuxServer.io.', en: 'Web server and HTTPS certificates on your box, by LinuxServer.io.' },
		we: { de: 'Wir tragen deine Domain ein.', en: 'We enter your domain.' } },
	{ name: 'Tinyauth', url: 'https://github.com/tinyauthapp/tinyauth', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/tinyauthapp/tinyauth/blob/main/LICENSE',
		does: { de: 'Die Anmeldeseite vor deinen Apps.', en: 'The login page in front of your apps.' },
		we: { de: 'Unverändert. Bei uns schützt es den Verwaltungsbereich.', en: 'Unchanged. We use it to protect our admin area.' } },
	{ name: 'Gluetun', url: 'https://github.com/passteque/gluetun', licence: 'MIT', licenceUrl: 'https://github.com/passteque/gluetun/blob/master/LICENSE',
		does: { de: 'Der VPN-Client auf deiner Box.', en: 'The VPN client on your box.' },
		we: { de: 'Wir tragen deine AirVPN-Schlüssel und den Port ein.', en: 'We enter your AirVPN keys and the port.' } },
	{ name: 'Hermes Agent', url: 'https://github.com/NousResearch/hermes-agent', licence: 'MIT', licenceUrl: 'https://github.com/NousResearch/hermes-agent/blob/main/LICENSE',
		does: { de: 'Der KI-Assistent auf deiner Box, von Nous Research.', en: 'The AI assistant on your box, by Nous Research.' },
		we: { de: 'Wir geben ihm Zugang zu Sprachmodellen, mit festem Monatsbudget.', en: 'We give it access to language models, with a fixed monthly budget.' } },
	{ name: 'SnappyMail', url: 'https://github.com/the-djmaze/snappymail', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/the-djmaze/snappymail/blob/master/LICENSE',
		does: { de: 'Das Webmail für dein Postfach.', en: 'The webmail for your mailbox.' },
		we: { de: 'Es läuft auf deiner Box. Wir tragen die Server deines Mail-Anbieters ein.', en: 'It runs on your box. We enter the servers of your mail provider.' } },
	{ name: 'RustiCal', url: 'https://github.com/lennart-k/rustical', licence: 'AGPL-3.0', licenceUrl: 'https://github.com/lennart-k/rustical/blob/main/LICENSE',
		does: { de: 'Der Server für Kalender und Kontakte.', en: 'The server for calendars and contacts.' },
		we: { de: 'Er gehört zu Neo. Wir planen damit auch die Arbeit in unserer Werkstatt.', en: 'It is part of Neo. We also use it to plan the work in our workshop.' } },
	{ name: 'Calino', url: 'https://github.com/Ivan-Malinovski/calino', licence: 'MIT', licenceUrl: 'https://github.com/Ivan-Malinovski/calino/blob/main/LICENSE',
		does: { de: 'Die Kalender-Oberfläche im Browser.', en: 'The calendar in your browser.' },
		we: { de: 'Unverändert, Teil von Neo.', en: 'Unchanged, part of Neo.' } },
	{ name: 'restic', url: 'https://restic.net', licence: 'BSD-2-Clause', licenceUrl: 'https://github.com/restic/restic/blob/master/LICENSE',
		does: { de: 'Verschlüsselte Backups.', en: 'Encrypted backups.' },
		we: { de: 'Neo ruft es auf. Wir stellen nur das Ziel bereit.', en: 'Neo runs it. We only provide the target.' } },
	{ name: 'age', url: 'https://github.com/FiloSottile/age', licence: 'BSD-3-Clause', licenceUrl: 'https://github.com/FiloSottile/age/blob/main/LICENSE',
		does: { de: 'Verschlüsselung für Schlüssel und Geheimnisse.', en: 'Encryption for keys and secrets.' },
		we: { de: 'Unverändert, Teil von Neo.', en: 'Unchanged, part of Neo.' } },
	{ name: 'SvelteKit', url: 'https://svelte.dev', licence: 'MIT', licenceUrl: 'https://github.com/sveltejs/kit/blob/main/LICENSE',
		does: { de: 'Das Web-Framework dieser Website.', en: 'The web framework of this website.' },
		we: { de: 'Shop und Mitgliederbereich sind damit gebaut.', en: 'The shop and the member area are written with it.' } },
	{ name: 'SQLite', url: 'https://sqlite.org', licence: 'Public Domain', licenceUrl: 'https://sqlite.org/copyright.html',
		does: { de: 'Die Datenbank dieser Website, eine einzige Datei.', en: 'The database of this website, one single file.' },
		we: { de: 'Speichert Bestellungen, Mitglieder und Buchhaltung.', en: 'It stores orders, members and the books.' } }
];

export interface Partner { name: string; url: string; terms: string; does: Text; we: Text }
export const PARTNERS: Partner[] = [
	{ name: 'AirVPN', url: 'https://airvpn.org', terms: 'https://airvpn.org/tos/',
		does: { de: 'Betreibt das VPN-Netz, die Konten und die Portweiterleitung.', en: 'Runs the VPN network, the accounts and the port forwarding.' },
		we: { de: 'Wir kaufen für dich ein eigenes Konto für bis zu 5 Geräte und richten deine Box ein. Jeder Neo erhält eigene WireGuard-Schlüssel und einen weitergeleiteten Port.', en: 'We buy an account for you alone, for up to 5 devices, and set up your box. Each Neo gets its own WireGuard keys and a forwarded port.' } },
	{ name: 'rsync.net', url: 'https://www.rsync.net', terms: '',
		does: { de: 'Speichert die verschlüsselten Backups in Zürich.', en: 'Stores the encrypted backups in Zurich.' },
		we: { de: 'Wir mieten den Platz und teilen ihn auf. Verschlüsselt wird auf deiner Box.', en: 'We rent the space and share it out. Your box does the encryption.' } },
	{ name: 'OpenRouter', url: 'https://openrouter.ai', terms: 'https://openrouter.ai/terms',
		does: { de: 'Leitet Anfragen an Sprachmodelle von Anthropic, OpenAI und anderen weiter.', en: 'Passes requests to language models by Anthropic, OpenAI and others.' },
		we: { de: 'Wir rechnen den Verbrauch ab und achten auf dein Monatsbudget. Die Texte speichern wir nicht.', en: 'We bill the usage and keep it within your monthly budget. We do not store the texts.' } },
	{ name: 'Hosttech', url: 'https://www.hosttech.ch', terms: 'https://www.hosttech.ch/agb/',
		does: { de: 'Schweizer Registrar: registriert Domains und betreibt die DNS-Server.', en: 'Swiss registrar: registers domains and runs the DNS servers.' },
		we: { de: 'Wir bestellen die Domain und schreiben die DNS-Einträge.', en: 'We order the domain and write the DNS records.' } },
	{ name: 'Migadu / Purelymail', url: 'https://migadu.com', terms: 'https://migadu.com/terms/',
		does: { de: 'Empfangen, filtern und versenden die Mails.', en: 'Receive, filter and send the mail.' },
		we: { de: 'Wir legen dein Postfach bei einem der beiden an und verbinden das Webmail.', en: 'We create your mailbox with one of the two and connect the webmail.' } },
	{ name: 'Stripe', url: 'https://stripe.com/ch', terms: 'https://stripe.com/ch/legal/consumer',
		does: { de: 'Wickelt Zahlungen und Abos ab.', en: 'Handles payments and subscriptions.' },
		we: { de: 'Wir sehen nie deine Kartennummer, nur ob bezahlt wurde.', en: 'We never see your card number, only whether you paid.' } },
	{ name: 'TWINT', url: 'https://www.twint.ch', terms: 'https://www.twint.ch/rechtliches/',
		does: { de: 'Schweizer Zahlungs-App.', en: 'Swiss payment app.' },
		we: { de: 'Wir bieten sie über Stripe an.', en: 'We offer it through Stripe.' } }
];

export interface Asset { name: Text; url: string; author: string; authorUrl?: string; licence: string; licenceUrl: string; use: Text }
const CC = { licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };
const ZIMA = { author: 'IceWhaleTech / ZimaSpace', authorUrl: 'https://github.com/IceWhaleTech/ZimaDocs', licence: 'MIT', licenceUrl: 'https://github.com/IceWhaleTech/ZimaDocs/blob/main/LICENSE',
	use: { de: 'Produktfoto des Herstellers aus den ZimaDocs. Als Ausschnitt gezeigt.', en: 'Product photo by the maker, from ZimaDocs. Shown cropped.' } };
const NEO = { author: 'madebydamo/neo', authorUrl: 'https://github.com/madebydamo/neo', licence: 'MIT', licenceUrl: 'https://github.com/madebydamo/neo/blob/master/LICENSE' };
/** Photos need their author next to the picture too: see Credit.svelte. */
export const PHOTOS = {
	zimaboard: { name: { de: 'ZimaBoard mit Zubehör', en: 'ZimaBoard with accessories' }, url: 'https://github.com/IceWhaleTech/ZimaDocs/blob/main/source/images/Get-Started-with-ZimaBoard/quickstart-preparation.jpg', ...ZIMA },
	zimablade: { name: { de: 'ZimaBlade', en: 'ZimaBlade' }, url: 'https://github.com/IceWhaleTech/ZimaDocs/blob/main/source/images/guides/zimablade-single-board-server-for-cyber-native.jpg', ...ZIMA },
	minipc: { name: { de: 'Mini-PC «Intel NUC8»', en: 'Mini PC “Intel NUC8”' }, url: 'https://commons.wikimedia.org/wiki/File:Intel_NUC8.jpg', author: 'Laserlicht', ...CC,
		use: { de: 'Wikimedia Commons. Verkleinert.', en: 'Wikimedia Commons. Reduced in size.' } },
	alps: { name: { de: 'Zürichsee «Alps from Zurich»', en: 'Lake Zurich “Alps from Zurich”' }, url: 'https://commons.wikimedia.org/wiki/File:Alps_from_zurich.jpg', author: 'Matias Senger (Yabqnoc6fty)', ...CC,
		use: { de: 'Wikimedia Commons. Verkleinert und als Ausschnitt gezeigt.', en: 'Wikimedia Commons. Reduced in size and shown cropped.' } }
} satisfies Record<string, Asset>;
export type PhotoId = keyof typeof PHOTOS;
export const ASSETS: Asset[] = [
	{ name: { de: 'Bildschirmfotos von Neo', en: 'Screenshots of Neo' }, url: 'https://github.com/madebydamo/neo/tree/master/docs/images', ...NEO,
		use: { de: 'Unverändert aus der Dokumentation von Neo.', en: 'Unchanged, from the Neo documentation.' } },
	{ name: { de: 'Logo von Neo', en: 'Neo logo' }, url: 'https://github.com/madebydamo/neo/blob/master/cli/static/neo-icon.svg', ...NEO,
		use: { de: 'Unverändert. Auch das Logo von Heimcloud ist daraus entstanden: Wir haben Farben und Schweizerkreuz ergänzt.', en: 'Unchanged. The Heimcloud logo is based on it: we changed the colours and added the Swiss cross.' } },
	PHOTOS.zimaboard,
	PHOTOS.zimablade,
	PHOTOS.minipc,
	PHOTOS.alps
];
