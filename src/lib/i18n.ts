import { BOX_FROM, type BoxPhoto, type Lang } from '#lib/catalog.ts';
import { chf } from '#lib/money.ts';

const de = {
	common: {
		perMonth: 'pro Monat', perYear: 'pro Jahr', month: '/ Monat', year: '/ Jahr', once: 'einmalig', total: 'Total', today: 'Heute fällig', remove: 'Entfernen', continue: 'Weiter zur Kasse', added: 'Im Warenkorb',
		copy: 'Kopieren', copied: 'Kopiert', status: 'Status', from: 'ab', date: 'Datum', email: 'E-Mail-Adresse', name: 'Name', save: 'Speichern', print: 'Drucken', free: 'ohne Aufpreis', yes: 'Ja', no: 'Nein', skip: 'Zum Inhalt'
	},
	/** How often something is charged. The same words in the price tags, the summary and the bar. */
	cad: {
		tag: { once: 'Einmalig', month: 'Monatlich', year: 'Jährlich' },
		short: { month: 'Mt.', year: 'Jr.' },
		title: { once: 'Einmalig heute', month: 'Monatlicher Mitgliederbeitrag', year: 'Jährlicher Mitgliederbeitrag' },
		unit: { once: '', month: '/ Monat', year: '/ Jahr' }, unitShort: { once: '', month: '/Mt.', year: '/Jahr' },
		part: { once: 'Einmalig', month: 'erster Monat', year: 'erstes Jahr' },
		then: 'Danach', noThen: 'Danach fallen keine weiteren Kosten an.',
		domains: (v: string) => `Domains (${v} / Jahr) verlängern wir nie ungefragt.`,
		brought: 'Deine eigene Domain'
	},
	bar: {
		label: 'Deine Auswahl', own: 'Eigener Neo', ownHint: 'Box hinzufügen', mailIn: 'Dein Gerät', mailInHint: 'wird eingesendet', change: 'Box ändern', removeBox: 'Box entfernen',
		noDomain: 'Keine Domain', domain: 'Domain', nothing: 'Noch nichts gewählt', nothingHint: 'Wähle zuerst eine Box, einen Dienst oder eine Domain.', checkout: 'Zur Kasse', chosen: 'gewählt',
		s: { streamproxy: 'Zugang', llm: 'KI', vpn: 'VPN', backup: 'Backup', mail: 'Mail' },
		disk: { sata1: '1 TB SATA-SSD', sata2: '2 TB SATA-SSD', nvme1: '1 TB NVMe', nvme2: '2 TB NVMe', hdd4: '4 TB HDD', hdd8: '8 TB HDD', own: 'Eigene Disk' }, withoutNeo: 'ohne Neo'
	},
	sandbox: 'DEV / SANDBOX MODE — Stripe-Testkarte 4242 4242 4242 4242 · Alle Anbieter sind simuliert, es wird nichts gekauft',
	nav: { hardware: 'Hardware', flash: 'Gerät einsenden', club: 'Club-Dienste', apps: 'Apps', verein: 'Der Verein', credits: 'Wer macht was?', account: 'Konto', cart: 'Warenkorb', menu: 'Menü', other: 'English' },
	footer: { line: 'Ein Schweizer Verein, der Self-Hosting einfach macht. Nicht gewinnorientiert.', legal: 'Impressum, Datenschutz, AGB', source: 'Quellcode', why: 'Warum ein Verein?', built: 'Läuft auf Neo, NixOS, SvelteKit und SQLite.' },
	home: {
		title: 'Heimcloud: dein eigener Server zuhause',
		h1: ['Deine Fotos, Passwörter und Kalender.', 'Auf deinem eigenen Server.'],
		lead: 'Heimcloud ist ein Schweizer Verein. Wir bringen Neo zu dir nach Hause: freie Open-Source-Software, die aus einem kleinen Computer deine private Cloud macht. Du bekommst eine fertige Box und Hilfe, wenn du sie brauchst.',
		cta: 'Box zusammenstellen', cta2: 'Was ist Neo?',
		pathsTitle: 'So fängst du an',
		paths: [
			{ href: '/hardware', t: 'Fertige Box kaufen', d: 'Wir bauen sie zusammen, installieren Neo und testen sie. Du steckst zwei Kabel ein.', p: `ab ${chf(BOX_FROM)}` },
			{ href: '/flash-service', t: 'Dein Gerät einsenden', d: 'Du hast schon einen passenden Mini-PC? Schick ihn uns. Wir installieren Neo und senden ihn versichert zurück.', p: 'CHF 89.00' },
			{ href: '/club', t: 'Nur die Dienste nutzen', d: 'Dein Neo läuft schon? Hol dir dazu, was du brauchst: öffentlichen Zugang, Backups, Mail oder KI-Guthaben.', p: 'ab CHF 30.00 / Jahr' }
		],
		shot: 'Die echte Oberfläche von Neo, am Computer und auf dem Handy.',
		appsTitle: 'Was du mit Neo machen kannst',
		appsLead: 'Du schaltest ein, was du brauchst, und lässt den Rest aus. Jede App läuft auf deiner eigenen Box.',
		replaces: 'Ersetzt', appsMore: 'Das ist nur eine Auswahl.', appsAll: 'Alle Apps in Neo durchsuchen', appsHermes: 'Fehlt deine Wunsch-App? Mit Hermes lässt sich praktisch jeder Dienst als Plugin ergänzen.',
		neoTitle: 'Gebaut auf Neo',
		neoLead: 'Neo ist ein freies Open-Source-Projekt für deinen Server zuhause, aufgebaut auf NixOS. Du kannst es gratis herunterladen und selbst betreiben, auch ganz ohne uns.',
		neoRole: 'Heimcloud ist für alle da, die dabei gerne Hilfe haben. Wir liefern fertige Boxen, richten Neo ein und helfen weiter, wenn etwas klemmt.',
		neoLink: 'Neo auf GitHub', neoBadge: 'Open Source, MIT-Lizenz',
		neoGuides: 'Anleitungen sind eingebaut, Schritt für Schritt: von Google Fotos wegkommen, Werbung blockieren, Passwörter teilen. Die Oberfläche von Neo ist auf Englisch.',
		neo: {
			app: { t: 'Apps mit einem Schalter', d: 'Fotos, Passwörter, Kalender, KI: Schalter umlegen, auf «Activate» klicken, fertig. Neo installiert die App und hält sie aktuell.' },
			versioning: { t: 'Jederzeit zurück', d: 'Neo merkt sich jede Änderung. Geht nach einem Update etwas nicht mehr, kehrst du zum Stand davor zurück.' },
			access: { t: 'Sehen, wer Zugriff hat', d: 'Eine Karte zeigt, was nur zuhause erreichbar ist, was auch übers Internet geht und wo man sich zuerst anmelden muss.' }
		},
		vereinTitle: 'Warum ein Verein und keine Firma?',
		verein: 'Echte Privatsphäre und digitale Unabhängigkeit, auch für Leute ohne Technikwissen. Wer unsere Club-Dienste nutzt, ist automatisch Vereinsmitglied — mit Stimmrecht über die Zukunft von Heimcloud.',
		why: [
			{ t: 'Privatsphäre als Hauptziel', d: 'Echte Privatsphäre, digitale Souveränität, Open Source und ein eigener Server, den auch Nicht-Techniker bedienen können.' },
			{ t: 'Kein Bedarf für externes Kapital', d: 'Ein Verein nach Art. 60 ff. ZGB hat keine Aktionäre und braucht kein Risikokapital. Mit dem Buchen von Club-Diensten wirst du automatisch Vereinsmitglied mit Stimmrecht an der Vereinsversammlung; deine monatlichen und jährlichen Gebühren sind dein Vereinsmitgliederbeitrag. Die Beiträge decken die realen laufenden Kosten: Leider ist es bis heute nicht gratis, Dienste im Internet zu veröffentlichen und gleichzeitig privat zu bleiben — eine öffentliche IP und eine Domain kosten praktisch immer Geld. VPN, KI und Backups sind optional; sobald private Daten auf der Box liegen, gehören Backups aber natürlich dazu. Was übrig bleibt, fliesst zurück in Infrastruktur, Anleitungen und Open Source.' },
			{ t: 'Du kannst jederzeit gehen', d: 'Box, Daten und Software gehören zu 100 % dir. Du kannst jeden Dienst jederzeit kündigen und Neo selbst weiterbetreiben.' }
		],
		whyMore: 'Warum wir ein Verein sind', whyClub: 'Club-Dienste ansehen',
		vereinPhoto: 'Zürichsee und Alpen.',
		mapTitle: 'So ist deine Box mit der Welt verbunden',
		mapLead: 'Auf deinem Neo läuft das Plugin github:heimcloud/club. Es holt nur die Einstellungen der Dienste, die du gebucht hast. Wähle einen Dienst und sieh, welchen Weg die Daten nehmen.',
		map: {
			streamproxy: { t: 'Öffentlicher Zugang', d: 'Wer seine Apps nutzen und über das Internet öffnen will, braucht eine feste öffentliche IP-Adresse. Normale Heimanschlüsse bieten das nicht. Dieser Dienst stellt sie dir bereit: Deine Box verbindet sich selbst mit unserem Zugang, ohne Router-Einstellungen und ohne eigenen Mietserver. Ohne eine feste öffentliche IP-Adresse (über diesen Dienst, einen eigenen Mietserver oder Portfreigabe am Router) funktioniert Neo nicht. Entschlüsselt wird erst auf deiner Box, wir können nicht mitlesen.' },
			backup: { t: 'Offsite-Backup', d: 'Sichert jede Nacht eine verschlüsselte Kopie deiner Fotos, Dokumente und App-Daten in Zürich. Wenn dein Server kaputtgeht, gestohlen wird oder es brennt, kannst du alles wiederherstellen. Den Schlüssel hast nur du. Tipp: Mit einer zweiten Neo-Box (z. B. bei Freunden) geht das dank «Backup Store» auch gratis untereinander.' },
			vpn: { t: 'VPN', d: 'Anonymisiert die Apps, die du auswählst, und erhöht deine Privatsphäre im offenen Netz: Sie gehen über einen VPN-Server ins Internet statt über deinen Heimanschluss. Websites sehen so nicht deine echte IP-Adresse. Jede Box bekommt eigene Schlüssel und einen eigenen weitergeleiteten Port.' },
			llm: { t: 'KI-Guthaben', d: 'Dein Assistent Hermes nutzt Sprachmodelle über OpenRouter. Ist dein Monatsbudget aufgebraucht, macht er Pause. Wir wählen laufend günstige und starke Modelle aus, damit du das beste Erlebnis aus deinem Guthaben herausholst.' },
			mail: { t: 'Managed Mail', d: 'Ein spezialisierter Mail-Anbieter empfängt und versendet deine Mails. Du liest und schreibst sie im Webmail auf deiner eigenen Box.' }
		},
		mapNodes: { home: 'Bei dir zuhause', box: 'Deine Neo-Box', edge: 'Heimcloud Edge', net: 'Internet', meter: 'KI-Monatsbudget', budget: 'Budget', backup: 'rsync.net Zürich', vpn: 'VPN-Server', llm: 'OpenRouter', mail: 'Mail-Anbieter', visitors: 'Familie, Freunde, Handy' },
		priceTitle: 'Was es kostet und wer dahintersteht',
		priceLead: 'Deine gewählten Dienste sind dein Vereinsmitgliederbeitrag — du wirst damit automatisch Vereinsmitglied mit Stimmrecht. Du buchst nur, was du brauchst, und kündigst jederzeit einzeln. Eine zusätzliche Grundgebühr gibt es nicht.',
		priceHead: { service: 'Dienst', does: 'Was du bekommst', who: 'Betrieben von', price: 'Preis' },
		does: {
			streamproxy: 'Eine feste öffentliche IP-Adresse für deinen Server, damit du deine Apps von unterwegs über das Internet öffnen kannst — ohne Router-Einstellungen und ohne eigenen Mietserver.',
			llm: 'Guthaben für deinen KI-Assistenten. Mehr als CHF 5.00 im Monat zahlst du nur, wenn du selbst nachlädst.',
			vpn: 'Anonymisiert ausgewählte Apps auf deinem Server und erhöht deine Privatsphäre im offenen Netz. Eigenes Konto für bis zu 5 Geräte.',
			backup: 'Jede Nacht eine verschlüsselte Kopie deiner Daten ausserhalb deines Hauses, damit du alles wiederherstellen kannst. 250 GB, 500 GB, 1 TB oder 2 TB.',
			mail: 'Ein Postfach mit deiner Domain, Spamfilter und Webmail auf deiner Box.',
			domain: 'Beliebte Endungen wie .ch, .com und .swiss, fertig eingerichtet für deine Box.'
		},
		splitTitle: 'Wer macht was?',
		others: 'Das bauen und betreiben andere', othersList: ['Neo, die Heimserver-Software, und NixOS darunter', 'AirVPN: VPN-Netz und Konten', 'rsync.net: Backup-Speicher in Zürich', 'OpenRouter: Zugang zu den Sprachmodellen', 'Hosttech: Domains und DNS', 'Stripe und TWINT: Zahlungen'],
		ours: 'Das übernimmt der Verein', oursList: ['Hardware auswählen, zusammenbauen, testen, verschicken', 'Edge-Server für den öffentlichen Zugang betreiben', 'KI-Guthaben abrechnen und diesen Shop betreiben', 'Alle Dienste automatisch auf deiner Box einrichten', 'Dir helfen, wenn etwas nicht geht'],
		creditsLink: 'Alle Projekte, Partner und Lizenzen'
	},
	hw: {
		title: 'Stell deine Box zusammen', lead: 'Wir bestellen die Teile, bauen die Box zusammen, installieren Neo und testen alles. Dann schicken wir sie dir per PostPac Priority.',
		photo: {
			zimablade: 'Das ZimaBlade NAS Kit auf dem Foto des Herstellers, ohne Disk. Netzteil und Kabel können bei deiner Box anders aussehen.',
			minipc: 'Ein Beispiel für den Compact x86 Mini-PC: Intel NUC8. Dein Modell kann anders aussehen.'
		} as Record<BoxPhoto, string>,
		ownShort: 'Ohne vorinstalliertes Neo',
		ownNote: 'Ohne Disk liefern wir nur die Hardware — wir können Neo nicht vorinstallieren. Hardware über den Verein zu bestellen ist trotzdem völlig in Ordnung; du baust deine Disk ein und installierst Neo selbst (gratis, Open Source).', ownPick: 'Für eine startklare Box wähle oben eine SSD oder Festplatte.',
		neoTitle: 'Neo ist schon drauf', neo: 'Einstecken, im Browser öffnen, Apps einschalten. Mehr ist es nicht.',
		base: 'Box', storage: 'Speicher', storage1: '1. Disk (System)', storage2: '2. Disk (optional)',
		storage2Hint: 'Das ZimaBlade NAS Kit hat Platz für zwei SATA-Laufwerke — optional für zusätzlichen Speicher.',
		noSecondDrive: 'Keine zweite Disk', noSecondDriveHint: 'Eine Disk reicht für den Start.', recommended: 'Empfohlen',
		next: 'Weiter: Dienste & Domain wählen', skip: 'Direkt zur Kasse', servicesHint: 'Dienste und Domain sind freiwillig. Du kannst sie auch später dazubuchen.',
		shipping: 'PostPac Priority Schweiz', yourBox: 'Deine Bestellung',
		restoreTitle: 'Bestehendes Backup wiederherstellen (optional)',
		restoreLabel: 'Mein bestehendes Neo-Backup vor dem Versand einspielen',
		restoreHint: 'Du wechselst die Hardware oder ersetzt eine defekte Box? Wir spielen dein vorhandenes Neo-Backup vor dem Versand ein. Nach der Bestellung klären wir den sicheren Zugang zu deinem Backup (rsync.net, Neo Backup-Store oder externe Disk).',
		note: 'Garantie: 2 Jahre auf neue Hardware.'
	},
	flash: {
		title: 'Schick uns dein Gerät', lead: 'Wir installieren Neo auf deinem Mini-PC, verbinden ihn mit dem Club, testen ihn und schicken ihn versichert zurück.',
		photo: 'Das schickst du: einen x86-64-Mini-PC, hier als Beispiel ein Intel NUC8.', neo: 'Das kommt zurück: dein Gerät mit Neo. Geht einmal etwas schief, kehrst du zu einem früheren Stand zurück.',
		checkTitle: 'Passt dein Gerät?', checks: [
			{ k: 'cpu', q: 'Der Prozessor ist x86-64', h: 'Also Intel oder AMD, kein Raspberry Pi und kein Apple-Chip.' },
			{ k: 'ram', q: 'Mindestens 4 GB RAM', h: 'Für Fotos und Passwörter reicht das. Für viele Apps empfehlen wir 8 GB.' },
			{ k: 'net', q: 'Ein Ethernet-Anschluss', h: 'Die Box hängt per Kabel am Router.' },
			{ k: 'ssd', q: 'SSD oder NVMe ab 64 GB, Netzteil dabei', h: 'Eine zusätzliche Festplatte im Gerät ist kein Problem.' },
			{ k: 'bios', q: 'BIOS / UEFI ist nicht durch ein Passwort gesperrt', h: 'Wir müssen vom USB-Stick starten können (kein BIOS- oder Disk-Passwort). BitLocker unter Windows ist kein Problem — wir löschen die Disk vollständig.' }
		],
		ok: 'Dein Gerät passt. Du kannst den Service bestellen.', notYet: (n: number) => (n === 1 ? 'Noch ein Punkt offen.' : `Noch ${n} Punkte offen.`), unsure: 'Unsicher? Schreib uns das Modell, wir schauen nach.',
		device: 'Welches Gerät ist es?', deviceHint: 'Zum Beispiel: Intel NUC8i5, 16 GB RAM',
		restoreLabel: 'Bestehendes Neo-Backup wiederherstellen',
		restoreHint: 'Optional: Wir spielen dein vorhandenes Neo-Backup direkt bei der Installation wieder ein (über rsync.net, Neo Backup-Store oder eine mitgeschickte Disk).',
		erase: 'Ich habe meine Daten gesichert. Die Disk wird bei der Installation vollständig gelöscht.',
		price: 'Pauschal', includes: ['Installation von Neo', 'Verbindung mit dem Club (Plugin heimcloud/club)', 'Funktionstest: Netzwerk, Disk, Temperatur, Neustart', 'Versicherter Rückversand mit PostPac Priority'], notIncluded: 'Den Versand zu uns bezahlst du selbst.',
		order: 'Service bestellen', stepsTitle: 'So läuft es ab', steps: [
			{ t: 'Bestellen und Begleitschein drucken', d: 'Auf dem Schein stehen dein Code, eine Checkliste und unsere Adresse.' },
			{ t: 'Gerät an unsere Werkstatt schicken', d: 'Leg den Schein und das Netzteil ins Paket. Sobald das Paket ankommt, geben wir dir per Mail Bescheid.' },
			{ t: 'Wir installieren Neo, testen und schicken zurück', d: 'Wir löschen die Disk, installieren Neo, richten gebuchte Club-Dienste ein und testen Netzwerk, Speicher, Temperatur und Neustart. Danach senden wir dein Gerät versichert mit PostPac Priority zurück — die Sendungsnummer bekommst du per Mail.' },
			{ t: 'Zuhause einstecken', d: 'Netzwerkkabel und Netzteil anschliessen. Den Rest machst du im Browser.' }
		]
	},
	club: {
		title: 'Club-Dienste', lead: 'Für jedes Neo, egal ob von uns oder selbst gebaut. Mit deinen gewählten Diensten wirst du automatisch Vereinsmitglied mit Stimmrecht — deine monatlichen und jährlichen Gebühren sind dein Vereinsmitgliederbeitrag. Kündigen kannst du jederzeit.',
		accessTitle: 'So passen die Dienste in dein Neo', access: [
			{ t: 'Öffentlicher Zugang', d: 'Damit du deine Fotos, Passwörter und Apps von unterwegs über das öffentliche Internet öffnen kannst, braucht dein Server eine feste öffentliche IP-Adresse. Normale Heimanschlüsse bieten das nicht — dieser Dienst stellt dir genau diese feste IP-Adresse über unseren Schweizer Zugang bereit, ganz ohne komplizierte Router-Einstellungen oder eigenen Mietserver. In Neo bestimmst du pro App, was offen ist und was eine Anmeldung braucht.' },
			{ t: 'Domain', d: 'Gibt deiner Box und jeder App eine eigene Adresse.' },
			{ t: 'VPN', d: 'Anonymisiert ausgewählte Apps auf deinem Server (z. B. Browser, Suche) und erhöht deine Privatsphäre im offenen Netz: Der Datenverkehr läuft über einen VPN-Server statt über deinen Heimanschluss, sodass Websites nicht deine echte IP-Adresse sehen. Zusätzlich erhältst du ein eigenes Konto für bis zu 5 Geräte — auch für Handy und Laptop.' },
			{ t: 'Backup', d: 'Sichert jede Nacht eine verschlüsselte Kopie aller deiner Fotos, Dokumente und App-Daten ausserhalb deines Hauses. Wenn dein Server kaputtgeht, gestohlen wird oder es brennt, kannst du alles wiederherstellen.' }
		], accessCaption: 'Die Zugangskarte in Neo: links das Internet und dein Heimnetz, in der Mitte die Firewall, rechts deine Apps.',
		choose: 'Dienste auswählen', none: 'Brauche ich nicht', addBox: 'Box dazu bestellen', changeBox: 'Box ändern', usesDomain: 'Wird eingerichtet für', needsDomain: 'Dafür brauchst du eine Domain.', pickDomain: 'Domain wählen',
		backupPeerTip: 'Tipp: Hast du zwei Neo-Boxen — oder Freunde bzw. Familie mit einer Neo-Box? Mit dem eingebauten Dienst «Backup Store» könnt ihr verschlüsselte Backups kostenlos auf euren eigenen Boxen sichern. Dann brauchst du keinen bezahlten Backup-Dienst von uns.',
		s: {
			streamproxy: { t: 'Öffentlicher Zugang', d: 'Damit du deine Fotos, Passwörter und Apps von unterwegs über das öffentliche Internet öffnen kannst, braucht dein Server eine feste öffentliche IP-Adresse. Normale Heimanschlüsse bieten das nicht — dieser Dienst stellt dir genau diese feste IP-Adresse über unseren Schweizer Zugang bereit, ganz ohne komplizierte Router-Einstellungen oder eigenen Mietserver. In Neo bestimmst du pro App, was offen ist und was eine Anmeldung braucht.', f: 'Entspricht CHF 2.50 pro Monat. Braucht eine Domain. Ohne feste öffentliche IP-Adresse (über diesen Dienst, eigenen Mietserver oder Router-Portfreigabe) funktioniert Neo nicht.' },
			llm: { t: 'KI-Guthaben für Hermes', d: 'CHF 5.00 Monatsguthaben für den KI-Assistenten Hermes auf deiner Box. Wenn dein Guthaben aufgebraucht ist, macht Hermes Pause — eine Nachrechnung gibt es nicht.', f: 'Wir wählen laufend günstige und starke Modelle aus, damit du das beste Erlebnis aus deinem Guthaben herausholst. Bei Bedarf kannst du jederzeit CHF 5.00 oder CHF 10.00 nachladen.' },
			vpn: { t: 'VPN', d: 'Anonymisiert ausgewählte Apps auf deinem Server (z. B. Browser, Suche) und erhöht deine Privatsphäre im offenen Netz: Der Datenverkehr läuft über einen VPN-Server statt über deinen Heimanschluss, sodass Websites nicht deine echte IP-Adresse sehen. Zusätzlich erhältst du ein eigenes Konto für bis zu 5 Geräte — auch für Handy und Laptop.', f: 'Der Jahrespreis entspricht CHF 5.00 pro Monat. Eigenes Konto bei AirVPN; jeder Neo erhält eigene WireGuard-Schlüssel und einen weitergeleiteten Port. Handy und Laptop richtest du dort selbst ein:' },
			backup: { t: 'Offsite-Backup', d: 'Sichert jede Nacht eine verschlüsselte Kopie aller deiner Fotos, Dokumente und App-Daten ausserhalb deines Hauses. Wenn dein Server kaputtgeht, gestohlen wird oder es brennt, kannst du alles wiederherstellen.', f: 'Auf deiner Box verschlüsselt, bevor etwas dein Haus verlässt — niemand ausser dir kann die Daten lesen. Speicherplatz bei rsync.net in Zürich. Trage in Neo deinen eigenen SSH-Schlüssel ein: Geht die Box kaputt, kommst du nur damit an deine Backups. Nach einer Kündigung bewahren wir sie noch 30 Tage auf.' },
			mail: { t: 'Managed Mail', d: 'Ein Postfach mit deiner Domain. Der Mail-Anbieter filtert Spam und sorgt dafür, dass deine Mails ankommen. Das Webmail SnappyMail läuft auf deiner Box.', f: 'Braucht eine Domain. MX, SPF, DKIM und DMARC tragen wir ein.' }
		},
		planLabel: { 'streamproxy-year': 'Jahresbeitrag', 'llm-month': 'Monatsbeitrag', 'vpn-year': 'Jahresbeitrag, empfohlen', 'vpn-month': 'Monatsbeitrag, monatlich kündbar', 'backup-250': '250 GB', 'backup-500': '500 GB', 'backup-1000': '1 TB', 'backup-2000': '2 TB', 'mail-month': 'Monatsbeitrag, monatlich kündbar', 'mail-year': 'Jahresbeitrag' } as Record<string, string>,
		domTitle: 'Domain', domIntro: 'Deine Adresse im Internet. Öffentlicher Zugang und Managed Mail brauchen eine.', domNew: 'Neue Domain registrieren', domOwn: 'Ich habe bereits eine Domain',
		domLead: 'Gib einen Namen ein, zum Beispiel deinen Familiennamen. Oder gleich eine ganze Domain wie myfamily.io.', domLabel: 'Gewünschter Name', domPlaceholder: 'familie-muster', domTlds: 'Endung zuerst zeigen', domMore: (n: number) => `Alle ${n} Endungen anzeigen`, domChosen: 'Gewählte Domains', domFull: (n: number) => `Mehr als ${n} Domains gehen nicht in eine Bestellung.`,
		ownLead: 'Du behältst deine Domain bei deinem Anbieter. Nach der Bestellung siehst du im Konto, welche DNS-Einträge du dort hinzufügst.', ownLabel: 'Deine Domain', ownPlaceholder: 'meinefamilie.ch', ownSet: 'Übernehmen', ownBad: 'Das ist keine gültige Domain. Beispiel: meinefamilie.ch', ownTag: 'bringst du mit', newTag: 'wird registriert', domSearch: 'Suchen', domBusy: 'Wird gesucht …',
		free: 'Frei', taken: 'Vergeben', unknown: 'Wird vor der Registrierung geprüft', add: 'Hinzufügen', noPrice: 'Diese Endung bieten wir nicht an', domBad: 'Bitte nur Buchstaben, Ziffern und Bindestriche verwenden.', domFail: 'Die Suche hat nicht geklappt. Versuch es in einer Minute nochmals.',
		domIncl: 'Preis pro Jahr, inklusive DNS-Einträgen und Einrichtung auf deiner Box. Wir erinnern dich 30 Tage vor Ablauf und verlängern nie ungefragt. Deine Domain gehört dir: Wenn du Dienste kündigst oder die Domain selbst verwalten möchtest, kannst du jederzeit einen Domain-Transfer (Auth-Code) anfordern und sie zu einem anderen Anbieter mitnehmen.', summary: 'Deine Auswahl', nothing: 'Noch nichts gewählt.', live: 'Verfügbarkeit laut Registry (RDAP).', mock: 'Sandbox: erfundene Ergebnisse.'
	},
	apps: {
		title: 'Alle Apps und Dienste in Neo',
		lead: (n: number) => `${n} Dienste sind direkt eingebaut — ein Schalter in der Neo-Oberfläche genügt. Alle Projekte sind mit Lizenz und Link aufgeführt.`,
		hermesTitle: 'Fehlt deine Wunsch-App? Hermes fügt sie für dich hinzu.',
		hermesText: 'Neben diesen eingebauten Diensten kannst du praktisch jede andere Self-Hosting-App völlig problemlos über den eingebauten KI-Assistenten Hermes ergänzen. Sag Hermes einfach, welchen Dienst du brauchst — er erstellt und installiert ihn als Neo-Plugin, inklusive HTTPS, Login und Backup.',
		searchLabel: 'Apps durchsuchen',
		searchPh: 'App, Funktion oder Ersatz suchen — z. B. Google Fotos, PDF, Kalender, VPN …',
		filterLabel: 'Nach Kategorie filtern',
		all: 'Alle',
		cats: { media: 'Fotos & Medien', files: 'Dateien & Dokumente', productivity: 'Kalender & Alltag', web: 'Web & Tools', ai_dev: 'KI, Automation & Code', security: 'Passwörter & Sicherheit', network: 'Netzwerk & Zugang', system: 'Backups & System' },
		showing: (n: number, total: number) => (n === total ? `Alle ${total} eingebauten Dienste` : `${n} von ${total} Diensten`),
		reset: 'Filter zurücksetzen',
		partial: 'Teils proprietär',
		partialHint: 'Der Kern ist Open Source, das offizielle Container-Image oder der Standard-Dienst enthält jedoch einzelne proprietäre Teile.',
		emptyTitle: (q: string) => (q ? `Kein eingebauter Dienst für «${q}» gefunden.` : 'Keine Treffer für diese Auswahl.'),
		emptyHint: 'Kein Problem: Mit dem KI-Assistenten Hermes kannst du praktisch jeden beliebigen Dienst als Plugin auf deinem Neo nachrüsten.',
		ctaTitle: 'Bereit für deine eigene Box?',
		ctaText: 'Alle diese Apps laufen auf deiner eigenen Hardware — ganz ohne monatliche App-Abos.'
	},
	credits: {
		title: 'Wer macht was?', lead: 'Heimcloud baut auf der Arbeit vieler anderer auf. Hier stehen alle Kernprojekte und Partner, mit Lizenz und Link.',
		projects: 'Kernprojekte von Neo und Heimcloud', apps: 'Alle Apps und Dienste in Neo',
		appsLead: (n: number) => `Neo bringt ${n} fertige Dienste mit, jeder unter seiner eigenen Open-Source-Lizenz. Damit hier nichts willkürlich ausgewählt ist, findest du die vollständige, durchsuchbare Liste mit allen Projekt-Links und Lizenzen auf einer eigenen Seite:`,
		appsLink: 'Alle eingebauten Apps und Lizenzen ansehen',
		assets: 'Fotos und Bilder', asset: 'Bild', author: 'Urheber', icons: 'Die App-Symbole stammen aus den jeweiligen Open-Source-Projekten und sind in Neo enthalten. Die Zeichnung der Box auf der Startseite ist von uns.', use: 'Verwendung', partners: 'Firmen, deren Dienste wir einkaufen', does: 'Was es macht', we: 'Was Heimcloud damit macht', licence: 'Lizenz', terms: 'AGB', name: 'Projekt', partner: 'Partner',
		ours: 'Von uns selbst geschrieben', oursText: 'Diese Website mit Shop, Mitgliederbereich, Buchhaltung und KI-Guthaben sowie das Neo-Plugin heimcloud/club. Neo selbst ist ein eigenes Projekt von madebydamo.',
		marks: 'Alle Namen und Marken gehören ihren Inhabern. Ihre Nennung bedeutet keine Partnerschaft oder Empfehlung durch diese Firmen und Projekte.', font: 'Schriften'
	},
	checkout: {
		title: 'Kasse', empty: 'Dein Warenkorb ist leer.', emptyCta: 'Hardware ansehen', emptyCta2: 'Club-Dienste ansehen', item: 'Artikel', editBox: 'Box ändern', addBox: 'Box hinzufügen', editClub: 'Dienste und Domain ändern', mixed: 'Stripe führt Monats- und Jahresbeiträge getrennt. Darum steht das erste Jahr bei Stripe als einmaliger Posten. In 12 Monaten verlängert sich der Jahresbeitrag zum gleichen Preis.',
		you: 'Deine Angaben', emailHint: 'An diese Adresse gehen Bestätigung und Anmeldelink.', addressHint: 'Die Lieferadresse gibst du im nächsten Schritt bei Stripe ein.',
		agree: 'Ich akzeptiere die AGB, die Datenschutzerklärung sowie bei Club-Diensten die Vereinsmitgliedschaft (inkl. Stimmrecht; die gewählten Gebühren sind mein Vereinsmitgliederbeitrag).', agreeLink: 'AGB und Datenschutz lesen', pay: 'Mit Stripe bezahlen', paying: 'Stripe wird geöffnet …', simulate: 'Zahlung simulieren (Sandbox)', methods: 'TWINT, Karte, Apple Pay oder Google Pay. Welche Zahlungsarten erscheinen, hängt vom Warenkorb und deinem Gerät ab.',
		recur: (m: string, y: string) => `Nach der ersten Zahlung: ${[m && `${m} pro Monat`, y && `${y} pro Jahr`].filter(Boolean).join(' und ')}, bis du kündigst.`,
		err: { empty: 'Dein Warenkorb ist leer.', duplicate: (d: string) => `Für diese E-Mail-Adresse läuft bereits ein Abo dieser Art: ${d}. Du kannst es im Konto ändern.`, domain_taken: (d: string) => `${d} ist inzwischen vergeben. Entferne die Domain und wähle eine andere.`, needs_llm: 'Nachladen kannst du nur, wenn du das KI-Guthaben gebucht hast.', stripe_missing: 'Die Kasse ist noch nicht offen. Bitte versuch es später.', stripe_failed: 'Stripe hat nicht geantwortet. Es wurde nichts belastet. Versuch es nochmals.', email: 'Bitte prüfe deine E-Mail-Adresse.', agree: 'Bitte akzeptiere zuerst die AGB.' }
	},
	order: {
		title: (id: string) => `Bestellung ${id}`, thanks: 'Danke für deine Bestellung', pending: 'Stripe bestätigt gerade deine Zahlung. Diese Seite aktualisiert sich von selbst.', notPaid: 'Diese Bestellung ist noch nicht bezahlt.', confirm: 'Eine Bestätigung ist unterwegs an deine E-Mail-Adresse.',
		next: 'Wie es weitergeht', nextKit: 'Wir bestellen die Teile und bauen deine Box. Du bekommst eine Mail mit der Sendungsnummer.', nextMail: 'Drucke den Begleitschein aus und lege ihn zu deinem Gerät ins Paket.', nextDigital: 'Melde dich im Konto an und verbinde dein Neo.', rma: 'Begleitschein öffnen', account: 'Zum Konto', items: 'Was du bestellt hast', progress: 'Stand', track: 'Sendung bei der Post verfolgen', refunded: 'Zurückerstattet',
		st: { pending: 'Wartet auf Zahlung', paid: 'Bezahlt', parts_ordered: 'Teile bestellt', assembling: 'Wird gebaut und getestet', awaiting_parcel: 'Wir warten auf dein Paket', received: 'Paket angekommen', flashing: 'Neo wird installiert', shipped: 'Verschickt', completed: 'Abgeschlossen', refunded: 'Zurückerstattet', cancelled: 'Storniert' } as Record<string, string>,
		slip: { title: 'Begleitschein', code: 'Bestellnummer', to: 'Senden an', noAddress: 'Die Adresse unserer Werkstatt schicken wir dir per E-Mail. Bitte sende noch nichts ab.', sandbox: 'SANDBOX. Kein echtes Paket senden.', from: 'Absender', device: 'Gerät', list: 'Vor dem Verschicken', items: ['Daten gesichert. Die Disk wird vollständig gelöscht.', 'Netzteil liegt im Paket.', 'Dieser Schein liegt im Paket.', 'Gerät ist gut gepolstert und kann nicht verrutschen.', 'Keine losen Disks oder USB-Sticks im Paket.'], ours: 'Wird von der Werkstatt ausgefüllt', oursItems: ['Paket angekommen am', 'Neo installiert, Version', 'Test bestanden, Visum'], back: 'Zur Bestellung' }
	},
	login: {
		title: 'Anmelden', lead: 'Gib deine E-Mail-Adresse ein. Du bekommst einen Link, mit dem du dich ohne Passwort anmeldest.', send: 'Link schicken', sentTitle: 'Schau in dein Postfach', sent: 'Falls es zu dieser Adresse ein Konto gibt, ist der Link unterwegs. Er gilt 20 Minuten.', failed: 'Wir können gerade keine Mails verschicken. Bitte versuch es später nochmals.', bad: 'Bitte prüfe deine E-Mail-Adresse.', many: 'Zu viele Versuche. Warte ein paar Minuten.', again: 'Andere Adresse verwenden',
		dev: 'Sandbox-Postfach', devText: 'In der Sandbox steht der Link direkt hier:', verify: 'Anmeldung bestätigen', verifyText: 'Noch ein Klick, dann bist du angemeldet.', go: 'Jetzt anmelden', expired: 'Dieser Link ist abgelaufen. Fordere einen neuen an.', noAccount: 'Noch kein Konto? Es entsteht automatisch mit deiner ersten Bestellung.'
	},
	acc: {
		title: 'Dein Konto', out: 'Abmelden', servers: 'Meine Neo-Server', add: 'Neo-Server hinzufügen', addLabel: 'Name des Servers', addPh: 'z. B. Home NAS', create: 'Pairing-Token erstellen', noServers: 'Noch kein Server verbunden. Erstelle einen Pairing-Token und trage ihn auf deinem Neo ein.',
		pairTitle: (l: string) => `${l} verbinden`, pairOnce: 'Der Token gilt 24 Stunden und nur einmal. Er wird nur jetzt angezeigt.', pairSteps: ['Öffne auf deinem Neo «Settings → System → Plugins» und füge diese Adresse hinzu:', 'Öffne den Dienst «Heimcloud Club», schalte ihn ein und trage diese Adresse und diesen Token ein:', 'Klicke auf «Activate». Nach etwa einer Minute erscheint dein Server hier.'],
		online: 'Verbunden', offline: 'Meldet sich nicht', never: 'Noch keine Meldung', last: 'Letzte Meldung', version: 'Neo-Version', hash: 'Einstellungen', inSync: 'aktuell', outSync: 'Neue Einstellungen sind noch nicht übernommen', key: 'SSH-Fingerabdruck', inspect: 'Übermittelte Einstellungen ansehen', inspectHint: 'Genau diese Werte holt dein Server bei uns ab. Passwörter und Schlüssel sind verdeckt.', isPublic: 'Öffentlicher Server', makePublic: 'Als öffentlichen Server verwenden', publicHint: 'Öffentlicher Zugang, Domain und Webmail laufen auf einem Server.', revoke: 'Verbindung trennen', revokeSure: 'Trennen? Der Server verliert seinen VPN-Port und bekommt keine Einstellungen mehr.', err: 'Der Server meldet',
		reason: { off: 'Nicht gebucht', provisioning: 'Wird eingerichtet', needs_domain: 'Wartet auf eine Domain', needs_mailbox: 'Wartet auf deine Adresse', other_machine: 'Läuft auf deinem anderen Server' } as Record<string, string>,
		services: 'Meine Dienste', memberActive: 'Aktives Vereinsmitglied — deine laufenden Dienste sind dein Vereinsmitgliederbeitrag und geben dir Stimmrecht an der Vereinsversammlung.', noServices: 'Du hast noch keine Dienste gebucht.', book: 'Dienste ansehen', paidTo: 'Bezahlt bis', until: 'Läuft aus am', pastDue: 'Zahlung offen', cancel: 'Kündigen', cancelSure: 'Kündigen? Der Dienst läuft bis zum Ende der bezahlten Zeit weiter.',
		vpnTitle: 'VPN', vpnText: 'Dein eigenes Konto bei AirVPN. Es gehört nur dir. Bis zu 5 Geräte sind möglich. Deine Neo-Server richten wir ein, Handy und Laptop verwaltest du direkt bei AirVPN.', vpnLink: 'AirVPN-Kundenbereich öffnen', reveal: 'Zugangsdaten anzeigen', hide: 'Zugangsdaten verbergen', user: 'Benutzername', pass: 'Passwort', server: 'Server', ip: 'WireGuard-IP', port: 'Port', device: 'Gerät', vpnWait: 'Wir richten dein AirVPN-Konto ein. Du bekommst Bescheid, sobald es bereit ist.', vpnNone: 'Verbinde zuerst einen Neo-Server.',
		llmTitle: 'KI-Guthaben', llmSpent: 'Diesen Monat verbraucht', llmReq: 'Anfragen', llmModels: 'Modelle', topup: (v: string) => `${v} nachladen`, llmNote: 'Am Ersten jedes Monats startet dein Monatsbudget neu. Nachgeladenes Guthaben gilt bis Ende Monat.',
		domTitle: 'Domains und Zugang', domNone: 'Noch keine Domain.', domOwn: 'Eigene Domain verbinden', domOwnHint: 'Eine Domain, die du schon besitzt, zum Beispiel home.muster.ch.', domTransfer: 'Deine Domain gehört dir: Wenn du unsere Dienste kündigst oder deine Domain selbst verwalten möchtest, kannst du jederzeit per E-Mail einen Domain-Transfer (Auth-Code) anfordern.', connect: 'Verbinden', primary: 'Hauptdomain', makePrimary: 'Zur Hauptdomain machen', expires: 'Bezahlt bis', renew: 'Um ein Jahr verlängern', pending: 'Wird registriert', dns: 'DNS-Einträge', dnsLive: 'Von uns eingetragen', dnsSim: 'Simuliert', dnsManual: 'Bitte trage diese Einträge bei deinem Domain-Anbieter ein.', dnsNone: 'Noch keine Einträge. Sie entstehen mit Öffentlichem Zugang oder Managed Mail.', badDomain: 'Das ist keine gültige Domain.', domExists: 'Diese Domain ist hier schon eingetragen.', tunnel: 'Öffentlicher Zugang', edges: 'Zugangsserver',
		bkTitle: 'Offsite-Backup', bkHost: 'Ziel', bkQuota: 'Speicher', bkFor: 'Eingerichtet für', bkWait: 'Wird eingerichtet, sobald ein Neo-Server verbunden ist.',
		mailTitle: 'Managed Mail', mailChoose: 'Wähle deine Adresse. Sie lässt sich später nicht ändern.', mailLocal: 'Vor dem @', mailDomain: 'Domain', mailCreate: 'Postfach erstellen', mailNoDomain: 'Dafür brauchst du zuerst eine Domain.', mailAddr: 'Adresse', mailWait: 'Dein Postfach wird eingerichtet.', mailBad: 'Diese Adresse ist nicht möglich. Erlaubt sind Buchstaben, Ziffern, Punkt und Bindestrich.',
		orders: 'Bestellungen', noOrders: 'Noch keine Bestellung.', open: 'Ansehen', billing: 'Rechnungen und Zahlungsmittel', portal: 'Abrechnung bei Stripe öffnen', portalNone: 'Nach deiner ersten Zahlung kannst du hier dein Zahlungsmittel ändern und Rechnungen herunterladen.', portalFail: 'Stripe hat nicht geantwortet. Versuch es in einer Minute nochmals.', paid: 'Bezahlt am', amount: 'Betrag'
	},
	legal: { title: 'Impressum, Datenschutz und AGB', draft: 'Stand: Dezember 2026' }
};
export type Dict = typeof de;

const en: Dict = {
	common: {
		perMonth: 'per month', perYear: 'per year', month: '/ month', year: '/ year', once: 'one-time', total: 'Total', today: 'Due today', remove: 'Remove', continue: 'Go to checkout', added: 'In your cart',
		copy: 'Copy', copied: 'Copied', status: 'Status', from: 'from', date: 'Date', email: 'Email address', name: 'Name', save: 'Save', print: 'Print', free: 'no extra cost', yes: 'Yes', no: 'No', skip: 'Skip to content'
	},
	cad: {
		tag: { once: 'One-time', month: 'Monthly', year: 'Yearly' },
		short: { month: 'mo', year: 'yr' },
		title: { once: 'One-time today', month: 'Monthly membership fee', year: 'Yearly membership fee' },
		unit: { once: '', month: '/ month', year: '/ year' }, unitShort: { once: '', month: '/mo', year: '/yr' },
		part: { once: 'One-time', month: 'first month', year: 'first year' },
		then: 'After that', noThen: 'There are no further costs after that.',
		domains: (v: string) => `We never renew domains (${v} / year) without asking.`,
		brought: 'Your own domain'
	},
	bar: {
		label: 'Your selection', own: 'Own Neo', ownHint: 'Add a box', mailIn: 'Your device', mailInHint: 'you send it in', change: 'Change the box', removeBox: 'Remove the box',
		noDomain: 'No domain', domain: 'Domain', nothing: 'Nothing chosen yet', nothingHint: 'Choose a box, a service or a domain first.', checkout: 'Checkout', chosen: 'chosen',
		s: { streamproxy: 'Public', llm: 'AI', vpn: 'VPN', backup: 'Backup', mail: 'Mail' },
		disk: { sata1: '1 TB SATA SSD', sata2: '2 TB SATA SSD', nvme1: '1 TB NVMe', nvme2: '2 TB NVMe', hdd4: '4 TB HDD', hdd8: '8 TB HDD', own: 'Own drive' }, withoutNeo: 'without Neo'
	},
	sandbox: 'DEV / SANDBOX MODE — Stripe test card 4242 4242 4242 4242 · All providers are simulated, nothing is bought',
	nav: { hardware: 'Hardware', flash: 'Send us your device', club: 'Club services', apps: 'Apps', verein: 'The club', credits: 'Who does what', account: 'Account', cart: 'Cart', menu: 'Menu', other: 'Deutsch' },
	footer: { line: 'A Swiss Verein that makes self-hosting easy. Not for profit.', legal: 'Legal notice, privacy, terms', source: 'Source code', why: 'Why a club?', built: 'Runs on Neo, NixOS, SvelteKit and SQLite.' },
	home: {
		title: 'Heimcloud: your own server at home',
		h1: ['Your photos, passwords and calendars.', 'On your own server.'],
		lead: 'Heimcloud is a Swiss Verein, a non-profit club. We bring Neo to your home: free, open-source software that turns a small computer into your private cloud. You get a box that is ready to use, and help when you need it.',
		cta: 'Build your box', cta2: 'What is Neo?',
		pathsTitle: 'How to get started',
		paths: [
			{ href: '/hardware', t: 'Buy a ready-made box', d: 'We assemble it, install Neo and test it. You plug in two cables.', p: `from ${chf(BOX_FROM)}` },
			{ href: '/flash-service', t: 'Send us your device', d: 'Already have a suitable mini PC? Send it to us. We install Neo and return it insured.', p: 'CHF 89.00' },
			{ href: '/club', t: 'Just use the services', d: 'Already running Neo? Add what you need: public access, backups, mail or AI credit.', p: 'from CHF 30.00 / year' }
		],
		shot: 'The real Neo interface, on desktop and phone.',
		appsTitle: 'What you can do with Neo',
		appsLead: 'Turn on what you need and leave the rest off. Every app runs on your own box.',
		replaces: 'Replaces', appsMore: 'This is just a selection.', appsAll: 'Search all apps in Neo', appsHermes: 'Missing an app? With Hermes you can add practically any other service as a plugin.',
		neoTitle: 'Built on Neo',
		neoLead: 'Neo is a free, open-source project for your server at home, built on NixOS. Anyone can download it and run it on their own, without us and at no cost.',
		neoRole: 'Heimcloud is here for everyone who would like some help with that. We supply ready-made boxes, set up Neo and lend a hand when something gets stuck.',
		neoLink: 'Neo on GitHub', neoBadge: 'Open source, MIT licence',
		neoGuides: 'Step-by-step guides are built in: leave Google Photos, block ads, share passwords.',
		neo: {
			app: { t: 'Apps with a switch', d: 'Photos, passwords, calendars, AI: flip the switch, click “Activate”, done. Neo installs the app and keeps it up to date.' },
			versioning: { t: 'Undo any change', d: 'Neo remembers every change. If something stops working after an update, you go back to how it was before.' },
			access: { t: 'See who has access', d: 'A map shows what only works at home, what is also reachable from the internet, and where you have to sign in first.' }
		},
		vereinTitle: 'Why a Swiss club (Verein), not a company?',
		verein: 'Real privacy and digital independence, for people without a technical background too. Anyone who uses our club services is automatically a member of the Verein — with a vote on the future of Heimcloud.',
		why: [
			{ t: 'Privacy as the main goal', d: 'Real privacy, digital sovereignty, open source and a home server that non-technical people can use.' },
			{ t: 'No need for outside capital', d: 'A Swiss Verein (Art. 60 ff. ZGB) has no shareholders and needs no venture capital. By booking club services you automatically become a voting member of the Verein; your monthly and yearly fees are your club membership fee (Vereinsmitgliederbeitrag). Fees cover real running costs: publishing on the internet while staying private is still not free — a public IP and a domain almost always cost money. VPN, AI and backups are optional, though as soon as private data lives on the box, backing it up is essential. Any surplus goes back into shared infrastructure, guides and open source.' },
			{ t: 'You can leave at any time', d: 'Hardware, data and software are 100% yours. You can cancel any club service at any time and keep running Neo on your own.' }
		],
		whyMore: 'Why we are a club', whyClub: 'See the club services',
		vereinPhoto: 'Lake Zurich and the Alps.',
		mapTitle: 'How your box connects to the world',
		mapLead: 'Your Neo runs the plugin github:heimcloud/club. It fetches only the settings for the services you use. Pick a service to see the route your data takes.',
		map: {
			streamproxy: { t: 'Public Access', d: 'Using your apps and opening them over the public internet takes a fixed public IP address. Regular home internet connections do not include one. This service provides it: your box connects to our gateway by itself, without router port forwarding or renting your own VPS. Without a fixed public IP address (through this service, your own VPS, or port forwarding on your router), Neo does not work. Traffic is only decrypted on your box, so we cannot read it.' },
			backup: { t: 'Offsite backup', d: 'Saves an encrypted copy of your photos, documents and app data in Zurich every night. If your server breaks, is stolen or damaged, you can restore everything. Only you have the key. Tip: With a second Neo box (for example at a friend’s home), Neo’s built-in Backup Store can also do this for free.' },
			vpn: { t: 'VPN', d: 'Anonymizes the apps you choose and increases your privacy on the open web: they go online through a VPN server instead of your home connection, so websites do not see your real IP address. Each box gets its own keys and its own forwarded port.' },
			llm: { t: 'AI credit', d: 'Your assistant Hermes uses language models through OpenRouter. When your monthly budget is used up, it takes a break. We continuously select fast, capable and cost-effective models so you get the best experience from your credit.' },
			mail: { t: 'Managed mail', d: 'A specialised mail provider receives and sends your mail. You read and write it in the webmail on your own box.' }
		},
		mapNodes: { home: 'In your home', box: 'Your Neo box', edge: 'Heimcloud edge', net: 'Internet', meter: 'Monthly AI budget', budget: 'Budget', backup: 'rsync.net Zurich', vpn: 'VPN server', llm: 'OpenRouter', mail: 'Mail provider', visitors: 'Family, friends, phone' },
		priceTitle: 'What it costs and who runs it',
		priceLead: 'Your chosen services are your club membership fee — booking them automatically makes you a voting member of the Verein. You pay only for what you need and can cancel each service separately. There is no extra base fee.',
		priceHead: { service: 'Service', does: 'What you get', who: 'Operated by', price: 'Price' },
		does: {
			streamproxy: 'A fixed public IP address for your server, so you can open your apps over the internet while away from home — without router port forwarding or renting your own VPS.',
			llm: 'Credit for your AI assistant. You never pay more than CHF 5.00 a month unless you top up yourself.',
			vpn: 'Anonymizes chosen apps on your server and increases your privacy on the open web. Your own account for up to 5 devices.',
			backup: 'An encrypted copy of your data off-site every night, so you can restore everything. 250 GB, 500 GB, 1 TB or 2 TB.',
			mail: 'A mailbox on your domain, spam filter, and webmail on your box.',
			domain: 'Popular endings such as .ch, .com and .swiss, set up for your box.'
		},
		splitTitle: 'Who does what?',
		others: 'Built and run by others', othersList: ['Neo, the home server software, and NixOS underneath', 'AirVPN: VPN network and accounts', 'rsync.net: backup storage in Zurich', 'OpenRouter: access to the language models', 'Hosttech: domains and DNS', 'Stripe and TWINT: payments'],
		ours: 'What our club does', oursList: ['Choosing, assembling, testing and shipping hardware', 'Running the edge servers for public access', 'Billing AI credit and running this shop', 'Setting up every service on your box automatically', 'Helping you when something does not work'],
		creditsLink: 'All projects, partners and licences'
	},
	hw: {
		title: 'Build your box', lead: 'We order the parts, put the box together, install Neo and test everything. Then we send it to you by PostPac Priority.',
		photo: {
			zimablade: 'The ZimaBlade NAS Kit in a photo by its maker, without a drive. Power supply and cables may look different in your box.',
			minipc: 'An example of the Compact x86 Mini-PC: an Intel NUC8. Your model may look different.'
		},
		ownShort: 'Without Neo pre-installed',
		ownNote: 'Without a drive we ship hardware only — we cannot pre-install Neo. Ordering hardware through the club is still completely fine; you install your own drive and Neo yourself (free, open source).', ownPick: 'Pick an SSD or HDD above for a ready-to-plug box.',
		neoTitle: 'Neo is already on it', neo: 'Plug it in, open it in your browser, turn on your apps. That is all.',
		base: 'Box', storage: 'Storage', storage1: '1st drive (system)', storage2: '2nd drive (optional)',
		storage2Hint: 'The ZimaBlade NAS Kit holds two SATA drives — optional for extra storage.',
		noSecondDrive: 'No second drive', noSecondDriveHint: 'One drive is enough to get started.', recommended: 'Recommended',
		next: 'Next: Add club services & domain', skip: 'Skip to checkout', servicesHint: 'Services and domain are optional. You can also add them later.',
		shipping: 'PostPac Priority Switzerland', yourBox: 'Your order',
		restoreTitle: 'Restore an existing backup (optional)',
		restoreLabel: 'Restore my existing Neo backup before shipping',
		restoreHint: 'Upgrading hardware or replacing a broken box? We restore your existing Neo backup onto the new box before shipping. After ordering, we coordinate secure access to your backup (rsync.net, Neo Backup Store or an external drive).',
		note: 'Warranty: 2 years on new hardware.'
	},
	flash: {
		title: 'Send us your device', lead: 'We install Neo on your mini PC, connect it to the club, test it and return it insured.',
		photo: 'What you send: an x86-64 mini PC, here an Intel NUC8 as an example.', neo: 'What comes back: your device with Neo. If something ever goes wrong, you go back to an earlier state.',
		checkTitle: 'Is your device suitable?', checks: [
			{ k: 'cpu', q: 'The processor is x86-64', h: 'That means Intel or AMD, not a Raspberry Pi or an Apple chip.' },
			{ k: 'ram', q: 'At least 4 GB of RAM', h: 'Enough for photos and passwords. For many apps we recommend 8 GB.' },
			{ k: 'net', q: 'An Ethernet port', h: 'The box connects to your router by cable.' },
			{ k: 'ssd', q: 'SSD or NVMe of 64 GB or more, power supply included', h: 'An additional hard drive inside is fine.' },
			{ k: 'bios', q: 'BIOS / UEFI is not locked with a password', h: 'We need to boot from a USB installer (no BIOS or drive password). Windows BitLocker is no problem — we wipe the drive completely.' }
		],
		ok: 'Your device is suitable. You can order the service.', notYet: (n: number) => (n === 1 ? 'One check left.' : `${n} checks left.`), unsure: 'Not sure? Send us the model name and we will check.',
		device: 'Which device is it?', deviceHint: 'For example: Intel NUC8i5, 16 GB RAM',
		restoreLabel: 'Restore an existing Neo backup',
		restoreHint: 'Optional: We restore your existing Neo backup during installation (from rsync.net, Neo Backup Store or a drive you include).',
		erase: 'I have backed up my data. The installation erases the whole drive.',
		price: 'Flat fee', includes: ['Installation of Neo', 'Connection to the club (heimcloud/club plugin)', 'Test: network, drive, temperature, restart', 'Insured return with PostPac Priority'], notIncluded: 'You pay the postage to us.',
		order: 'Order the service', stepsTitle: 'How it works', steps: [
			{ t: 'Order and print the packing slip', d: 'The slip has your code, a checklist and our address.' },
			{ t: 'Send the device to our workshop', d: 'Put the slip and the power supply in the parcel. We email you as soon as it arrives.' },
			{ t: 'We install Neo, test and ship back', d: 'We wipe the drive, install Neo, connect any booked club services and test network, storage, temperature and reboot. Then we ship your device back insured with PostPac Priority and email you the tracking number.' },
			{ t: 'Plug it in at home', d: 'Connect the network cable and the power supply. You do the rest in your browser.' }
		]
	},
	club: {
		title: 'Club services', lead: 'For every Neo, whether from us or built by you. Choosing club services automatically makes you a voting member of the Verein — your monthly and yearly fees are your club membership fee. Cancel whenever you like.',
		accessTitle: 'How the services fit into your Neo', access: [
			{ t: 'Public Access', d: 'To open your photos, passwords and apps over the public internet while away from home, your server needs a fixed public IP address. Regular home internet connections do not include one — this service gives your box that fixed public IP address through our Swiss gateway, without router port forwarding or renting your own VPS. In Neo you decide per app what is public and what needs a login.' },
			{ t: 'Domain', d: 'Gives your box and each app its own address.' },
			{ t: 'VPN', d: 'Anonymizes chosen apps on your server (such as browser or search) and increases your privacy on the open web: traffic runs through a VPN server instead of your home connection, so websites do not see your real IP address. You also get your own account for up to 5 devices — including your phone and laptop.' },
			{ t: 'Backup', d: 'Saves an encrypted copy of all your photos, documents and app data off-site every night. If your server breaks, is stolen or damaged, you can restore everything.' }
		], accessCaption: 'The access map in Neo: the internet and your home network on the left, the firewall in the middle, your apps on the right.',
		choose: 'Choose services', none: 'I do not need this', addBox: 'Add a box to the order', changeBox: 'Change the box', usesDomain: 'Will be set up for', needsDomain: 'You need a domain for this.', pickDomain: 'Choose a domain',
		backupPeerTip: 'Tip: Do you have two Neo boxes — or friends or family running Neo? With Neo’s built-in Backup Store service, you can store encrypted backups on each other’s boxes for free. Then you do not need a paid backup service from us.',
		s: {
			streamproxy: { t: 'Public Access', d: 'To open your photos, passwords and apps over the public internet while away from home, your server needs a fixed public IP address. Regular home internet connections do not include one — this service gives your box that fixed public IP address through our Swiss gateway, without router port forwarding or renting your own VPS. In Neo you decide per app what is public and what needs a login.', f: 'Works out at CHF 2.50 per month. Needs a domain. Without a fixed public IP address (through this service, your own VPS, or router port forwarding), Neo does not work.' },
			llm: { t: 'AI credit for Hermes', d: 'CHF 5.00 monthly credit for the Hermes AI assistant on your box. When your credit is used up, Hermes pauses — there is never a surprise bill.', f: 'We continuously select fast, capable and cost-effective models so you get the best experience from your credit. You can top up CHF 5.00 or CHF 10.00 whenever you need more.' },
			vpn: { t: 'VPN', d: 'Anonymizes chosen apps on your server (such as browser or search) and increases your privacy on the open web: traffic runs through a VPN server instead of your home connection, so websites do not see your real IP address. You also get your own account for up to 5 devices — including your phone and laptop.', f: 'The yearly plan works out at CHF 5.00 per month. Your own account with AirVPN; each Neo gets its own WireGuard keys and a forwarded port. You set up phone and laptop there yourself:' },
			backup: { t: 'Offsite backup', d: 'Saves an encrypted copy of all your photos, documents and app data off-site every night. If your server breaks, is stolen or damaged, you can restore everything.', f: 'Encrypted on your box before it leaves home — nobody else can read your data. Stored at rsync.net in Zurich. Add your own SSH key in Neo: if the box breaks, only that key opens your backups. After you cancel, we keep them for another 30 days.' },
			mail: { t: 'Managed mail', d: 'A mailbox on your domain. The mail provider filters spam and makes sure your mail arrives. The webmail SnappyMail runs on your box.', f: 'Needs a domain. We set up MX, SPF, DKIM and DMARC.' }
		},
		planLabel: { 'streamproxy-year': 'Yearly fee', 'llm-month': 'Monthly fee', 'vpn-year': 'Yearly fee, recommended', 'vpn-month': 'Monthly, cancel any month', 'backup-250': '250 GB', 'backup-500': '500 GB', 'backup-1000': '1 TB', 'backup-2000': '2 TB', 'mail-month': 'Monthly, cancel any month', 'mail-year': 'Yearly fee' },
		domTitle: 'Domain', domIntro: 'Your address on the internet. Public Access and managed mail need one.', domNew: 'Register a new domain', domOwn: 'I already own a domain',
		domLead: 'Enter a name, for example your family name. Or a full domain such as myfamily.io.', domLabel: 'The name you want', domPlaceholder: 'smith-family', domTlds: 'Show this ending first', domMore: (n: number) => `Show all ${n} endings`, domChosen: 'Chosen domains', domFull: (n: number) => `One order can hold up to ${n} domains.`,
		ownLead: 'You keep your domain with your provider. After the order, your account shows which DNS records to add there.', ownLabel: 'Your domain', ownPlaceholder: 'myfamily.ch', ownSet: 'Use this domain', ownBad: 'This is not a valid domain. Example: myfamily.ch', ownTag: 'you bring it', newTag: 'we register it', domSearch: 'Search', domBusy: 'Searching …',
		free: 'Available', taken: 'Taken', unknown: 'Checked before we register it', add: 'Add', noPrice: 'We do not offer this ending', domBad: 'Please use only letters, digits and hyphens.', domFail: 'The search did not work. Try again in a minute.',
		domIncl: 'Price per year, including DNS records and setup on your box. We remind you 30 days before it expires and never renew without asking. Your domain belongs to you: if you cancel our services or want to manage it yourself, you can request a domain transfer (auth code) at any time and move it to another registrar.', summary: 'Your selection', nothing: 'Nothing chosen yet.', live: 'Availability from the registry (RDAP).', mock: 'Sandbox: invented results.'
	},
	apps: {
		title: 'All apps and services in Neo',
		lead: (n: number) => `${n} services are built right in — one switch in the Neo web interface is enough. Every project is listed with its licence and link.`,
		hermesTitle: 'Missing an app? Hermes adds it for you.',
		hermesText: 'Beyond these built-in services, you can add practically any other self-hosted app with no trouble at all using the built-in Hermes AI assistant. Just tell Hermes what you need — it creates and installs it as a Neo plugin, complete with HTTPS, login and backups.',
		searchLabel: 'Search apps',
		searchPh: 'Search app, feature or what it replaces — e.g. Google Photos, PDF, calendar, VPN …',
		filterLabel: 'Filter by category',
		all: 'All',
		cats: { media: 'Photos & Media', files: 'Files & Documents', productivity: 'Calendar & Daily Life', web: 'Web & Tools', ai_dev: 'AI, Automation & Dev', security: 'Passwords & Security', network: 'Network & Access', system: 'Backups & System' },
		showing: (n: number, total: number) => (n === total ? `All ${total} built-in services` : `${n} of ${total} services`),
		reset: 'Reset filters',
		partial: 'Includes closed parts',
		partialHint: 'The core is open source, but the official container image or default service includes some closed-source components.',
		emptyTitle: (q: string) => (q ? `No built-in service found for “${q}”.` : 'No matches for this selection.'),
		emptyHint: 'No problem: with the Hermes AI assistant you can add practically any other service as a plugin on your Neo.',
		ctaTitle: 'Ready for your own box?',
		ctaText: 'All of these apps run on your own hardware — with no monthly app subscriptions.'
	},
	credits: {
		title: 'Who does what', lead: 'Heimcloud builds on the work of many others. Here are all the core projects and partners, with licence and link.',
		projects: 'Core projects behind Neo and Heimcloud', apps: 'All apps and services in Neo',
		appsLead: (n: number) => `Neo ships ${n} built-in services, each under its own open-source licence. So nothing here feels arbitrary, the complete searchable catalogue with every project link and licence has its own page:`,
		appsLink: 'Browse all built-in apps and licences',
		assets: 'Photography & visual assets', asset: 'Picture', author: 'Author', icons: 'The app icons come from their respective open-source projects and are included in Neo. We made the drawing of the box on the home page.', use: 'Use', partners: 'Companies whose services we buy', does: 'What it does', we: 'What Heimcloud does with it', licence: 'Licence', terms: 'Terms', name: 'Project', partner: 'Partner',
		ours: 'Written by us', oursText: 'This website with its shop, member area, bookkeeping and AI credit, and the Neo plugin heimcloud/club. Neo itself is a separate project by madebydamo.',
		marks: 'All names and marks belong to their owners. Naming them does not mean that these companies and projects are partners of Heimcloud or endorse it.', font: 'Typefaces'
	},
	checkout: {
		title: 'Checkout', empty: 'Your cart is empty.', emptyCta: 'See the hardware', emptyCta2: 'See the club services', item: 'Item', editBox: 'Change the box', addBox: 'Add a box', editClub: 'Change services and domain', mixed: 'Stripe keeps monthly and yearly membership fees apart. That is why Stripe lists the first year as a one-time item. In 12 months the yearly fee renews at the same price.',
		you: 'Your details', emailHint: 'The confirmation and your sign-in link go to this address.', addressHint: 'You enter the delivery address with Stripe in the next step.',
		agree: 'I accept the terms, the privacy policy and — when booking club services — membership in the Heimcloud Verein (including voting rights; the chosen fees are my membership fee).', agreeLink: 'Read the terms and privacy policy', pay: 'Pay with Stripe', paying: 'Opening Stripe …', simulate: 'Simulate payment (sandbox)', methods: 'TWINT, card, Apple Pay or Google Pay. Which methods appear depends on your cart and device.',
		recur: (m: string, y: string) => `After the first payment: ${[m && `${m} per month`, y && `${y} per year`].filter(Boolean).join(' and ')}, until you cancel.`,
		err: { empty: 'Your cart is empty.', duplicate: (d: string) => `This email address already has a subscription of this kind: ${d}. You can change it in your account.`, domain_taken: (d: string) => `${d} has been taken in the meantime. Remove it and choose another domain.`, needs_llm: 'You can only top up when you have the AI credit service.', stripe_missing: 'Checkout is not open yet. Please try again later.', stripe_failed: 'Stripe did not answer. You were not charged. Try again.', email: 'Please check your email address.', agree: 'Please accept the terms first.' }
	},
	order: {
		title: (id: string) => `Order ${id}`, thanks: 'Thank you for your order', pending: 'Stripe is confirming your payment. This page updates by itself.', notPaid: 'This order has not been paid yet.', confirm: 'A confirmation is on its way to your email address.',
		next: 'What happens next', nextKit: 'We order the parts and build your box. You get an email with the tracking number.', nextMail: 'Print the packing slip and put it in the parcel with your device.', nextDigital: 'Sign in to your account and connect your Neo.', rma: 'Open the packing slip', account: 'Go to your account', items: 'What you ordered', progress: 'Progress', track: 'Track the parcel with Swiss Post', refunded: 'Refunded',
		st: { pending: 'Waiting for payment', paid: 'Paid', parts_ordered: 'Parts ordered', assembling: 'Being built and tested', awaiting_parcel: 'Waiting for your parcel', received: 'Parcel arrived', flashing: 'Neo is being installed', shipped: 'Shipped', completed: 'Completed', refunded: 'Refunded', cancelled: 'Cancelled' },
		slip: { title: 'Packing slip', code: 'Order number', to: 'Send to', noAddress: 'We will email you the address of our workshop. Please do not send anything yet.', sandbox: 'SANDBOX. Do not send a real parcel.', from: 'Sender', device: 'Device', list: 'Before you send it', items: ['Data backed up. The whole drive will be erased.', 'Power supply is in the parcel.', 'This slip is in the parcel.', 'The device is well padded and cannot slip.', 'No loose drives or USB sticks in the parcel.'], ours: 'For our workshop', oursItems: ['Parcel arrived on', 'Neo installed, version', 'Test passed, initials'], back: 'Back to the order' }
	},
	login: {
		title: 'Sign in', lead: 'Enter your email address. You get a link that signs you in without a password.', send: 'Send the link', sentTitle: 'Check your inbox', sent: 'If there is an account for this address, the link is on its way. It is valid for 20 minutes.', failed: 'We cannot send email right now. Please try again later.', bad: 'Please check your email address.', many: 'Too many attempts. Wait a few minutes.', again: 'Use another address',
		dev: 'Sandbox inbox', devText: 'In the sandbox, the link is shown right here:', verify: 'Confirm sign-in', verifyText: 'One more click and you are signed in.', go: 'Sign in now', expired: 'This link has expired. Request a new one.', noAccount: 'No account yet? Your first order creates one.'
	},
	acc: {
		title: 'Your account', out: 'Sign out', servers: 'My Neo servers', add: 'Add a Neo server', addLabel: 'Name of the server', addPh: 'e.g. Home NAS', create: 'Create pairing token', noServers: 'No server connected yet. Create a pairing token and enter it on your Neo.',
		pairTitle: (l: string) => `Connect ${l}`, pairOnce: 'The token is valid for 24 hours and works once. It is shown only now.', pairSteps: ['On your Neo, open “Settings → System → Plugins” and add this address:', 'Open the “Heimcloud Club” service, switch it on and enter this address and this token:', 'Click “Activate”. Your server appears here after about a minute.'],
		online: 'Connected', offline: 'Not reporting', never: 'No report yet', last: 'Last report', version: 'Neo version', hash: 'Settings', inSync: 'up to date', outSync: 'New settings have not been applied yet', key: 'SSH fingerprint', inspect: 'See the settings we send', inspectHint: 'Your server fetches exactly these values from us. Passwords and keys are hidden.', isPublic: 'Public server', makePublic: 'Use as public server', publicHint: 'Public Access, domain and webmail run on one server.', revoke: 'Disconnect', revokeSure: 'Disconnect? The server loses its VPN port and gets no more settings.', err: 'The server reports',
		reason: { off: 'Not subscribed', provisioning: 'Being set up', needs_domain: 'Waiting for a domain', needs_mailbox: 'Waiting for your address', other_machine: 'Runs on your other server' },
		services: 'My services', memberActive: 'Active Verein member — your running services are your membership fee and give you a voting right at the general assembly.', noServices: 'You have no services yet.', book: 'See the services', paidTo: 'Paid until', until: 'Ends on', pastDue: 'Payment due', cancel: 'Cancel', cancelSure: 'Cancel? The service keeps running until the end of the paid period.',
		vpnTitle: 'VPN', vpnText: 'Your own account with AirVPN. It is yours alone. It covers up to 5 devices. We set up your Neo servers. You manage phone and laptop directly with AirVPN.', vpnLink: 'Open the AirVPN client area', reveal: 'Show login', hide: 'Hide login', user: 'Username', pass: 'Password', server: 'Server', ip: 'WireGuard IP', port: 'Port', device: 'Device', vpnWait: 'We are setting up your AirVPN account. We will let you know when it is ready.', vpnNone: 'Connect a Neo server first.',
		llmTitle: 'AI credit', llmSpent: 'Used this month', llmReq: 'Requests', llmModels: 'Models', topup: (v: string) => `Top up ${v}`, llmNote: 'Your monthly budget starts again on the first of each month. Top-ups are valid until the end of the month.',
		domTitle: 'Domains and access', domNone: 'No domain yet.', domOwn: 'Connect your own domain', domOwnHint: 'A domain you already own, for example home.smith.ch.', domTransfer: 'Your domain belongs to you: if you cancel our services or want to manage it yourself, email us at any time to request a domain transfer (auth code).', connect: 'Connect', primary: 'Main domain', makePrimary: 'Make main domain', expires: 'Paid until', renew: 'Renew for one year', pending: 'Being registered', dns: 'DNS records', dnsLive: 'Set by us', dnsSim: 'Simulated', dnsManual: 'Please add these records at your domain provider.', dnsNone: 'No records yet. Public Access or managed mail creates them.', badDomain: 'This is not a valid domain.', domExists: 'This domain is already listed here.', tunnel: 'Public Access', edges: 'Gateway',
		bkTitle: 'Offsite backup', bkHost: 'Target', bkQuota: 'Storage', bkFor: 'Set up for', bkWait: 'This is set up as soon as a Neo server is connected.',
		mailTitle: 'Managed mail', mailChoose: 'Choose your address. You cannot change it later.', mailLocal: 'Before the @', mailDomain: 'Domain', mailCreate: 'Create mailbox', mailNoDomain: 'You need a domain first.', mailAddr: 'Address', mailWait: 'Your mailbox is being set up.', mailBad: 'This address is not possible. Letters, digits, dots and hyphens are allowed.',
		orders: 'Orders', noOrders: 'No orders yet.', open: 'View', billing: 'Invoices and payment method', portal: 'Manage billing in Stripe', portalNone: 'After your first payment you can change your payment method and download invoices here.', portalFail: 'Stripe did not answer. Try again in a minute.', paid: 'Paid on', amount: 'Amount'
	},
	legal: { title: 'Legal notice, privacy and terms', draft: 'As of December 2026' }
};

export const dict: Record<Lang, Dict> = { de, en };
export const dateText = (iso: string | null | undefined, lang: Lang) =>
	iso ? new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)) : '';
export const dateTimeText = (iso: string | null | undefined, lang: Lang) =>
	iso ? new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '';
