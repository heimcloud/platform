import type { Lang } from '#lib/catalog.ts';

export interface Section { id: string; title: string; items: { h: string; p: string[] }[] }
export const LEGAL: Record<Lang, Section[]> = {
	de: [
		{ id: 'datenschutz', title: 'Datenschutz', items: [
			{ h: 'Verantwortlich', p: ['Verantwortlich für die Bearbeitung ist der oben genannte Verein. Es gilt das Schweizer Datenschutzgesetz (DSG).'] },
			{ h: 'Was wir speichern', p: [
				'Bestellungen: Name, E-Mail-Adresse, Lieferadresse, Telefonnummer für die Zustellung, bestellte Artikel und Zahlungsstatus. Kartennummern sehen und speichern wir nicht.',
				'Konto: gebuchte Dienste, verbundene Neo-Server mit Namen, öffentlichem SSH-Schlüssel, Neo-Version und Zeitpunkt der letzten Meldung.',
				'KI-Guthaben: Zeitpunkt, Modell, Anzahl Tokens und Kosten. Fragen und Antworten speichern wir nicht.',
				'Zugangsdaten für AirVPN, Mail und Tunnel speichern wir verschlüsselt, weil deine Box sie abholt.'
			] },
			{ h: 'Was wir nicht sehen', p: ['Die Daten auf deiner Box bleiben auf deiner Box. Backups verschlüsselt die Box selbst, den Schlüssel haben wir nicht. Beim öffentlichen Zugang leiten unsere Edge-Server verschlüsselten Verkehr weiter. Sie sehen IP-Adressen und Domainnamen, nicht den Inhalt.'] },
			{ h: 'Wer Daten von uns erhält', p: [
				'Stripe (Zahlung), Schweizer Post (Versand), Hosttech (Domains: die Angaben, die eine Registry verlangt), AirVPN (nur ein von uns gewählter Benutzername), rsync.net (verschlüsselte Backups), OpenRouter und das gewählte Sprachmodell (Inhalt deiner Fragen, ohne deinen Namen), der Mail-Anbieter (deine Mails, wenn du Managed Mail buchst).',
				'Einige dieser Firmen bearbeiten Daten ausserhalb der Schweiz, zum Beispiel in den USA oder in der EU. Nutze das KI-Guthaben nicht für Inhalte, die die Schweiz nicht verlassen dürfen.'
			] },
			{ h: 'Wie lange', p: ['Belege und Buchungen bewahren wir zehn Jahre auf, das verlangt das Obligationenrecht. Unbezahlte Bestellungen löschen wir nach sieben Tagen. Backups löschen wir 30 Tage nach Ende des Dienstes. Den Rest löschen wir, wenn du dein Konto schliessen lässt.'] },
			{ h: 'Cookies', p: ['Wir setzen drei Cookies: Sprache, Warenkorb und Anmeldung. Es gibt keine Statistik- oder Werbe-Cookies und keine Inhalte von Dritten auf dieser Website.'] },
			{ h: 'Deine Rechte', p: ['Du kannst Auskunft, Berichtigung, Herausgabe und Löschung verlangen. Eine E-Mail genügt. Du kannst dich auch an den Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) wenden.'] }
		] },
		{ id: 'agb', title: 'Allgemeine Geschäftsbedingungen', items: [
			{ h: 'Vereinsmitgliedschaft und Vertragspartner', p: [
				'Dein Vertrag besteht mit dem oben genannten Verein. Er ist ein Verein nach Art. 60 ff. ZGB und nicht gewinnorientiert.',
				'Wenn du Club-Dienste von Heimcloud nutzt, wirst du automatisch ordentliches Vereinsmitglied im Sinne der Statuten — mit Stimmrecht an der Vereinsversammlung über die Zukunft des Vereins. Die monatlichen und jährlichen Gebühren für deine gewählten Dienste sind dein Vereinsmitgliederbeitrag; eine zusätzliche Grundgebühr gibt es nicht. Bei einem einmaligen Hardware- oder Einsende-Auftrag ohne Club-Dienste entsteht keine wiederkehrende Mitgliedschaft.'
			] },
			{ h: 'Preise und Zahlung', p: ['Alle Preise sind in Schweizer Franken und Endpreise. Bezahlt wird im Voraus über Stripe. Der Vertrag — und bei Club-Diensten die Vereinsmitgliedschaft — entsteht mit der bezahlten Bestellung.'] },
			{ h: 'Mitgliederbeiträge und Kündigung', p: ['Die monatlichen und jährlichen Vereinsmitgliederbeiträge verlängern sich um die gleiche Dauer, bis du einzelne Dienste kündigst oder aus dem Verein austrittst. Du kannst jederzeit im Konto kündigen. Der Dienst läuft dann bis zum Ende der bezahlten Zeit; sind alle Club-Dienste beendet, endet auch die Vereinsmitgliedschaft auf Ende der bezahlten Periode. Angebrochene Perioden erstatten wir nicht. Domains werden für ein Jahr bezahlt, verlängern sich nicht von selbst und können jederzeit per Transfer (Auth-Code) zu einem anderen Anbieter mitgenommen werden.', 'KI-Guthaben gilt für den laufenden Kalendermonat und wird nicht übertragen.'] },
			{ h: 'Hardware und Garantie', p: ['Auf neue Hardware gilt eine Gewährleistung von zwei Jahren ab Lieferung. Bei einem Defekt reparieren oder ersetzen wir das Gerät oder erstatten den Preis. Ausgenommen sind Schäden durch Sturz, Flüssigkeit, falsche Stromversorgung oder selbst eingebaute Teile.', 'Unbenutzte Hardware nehmen wir innerhalb von 14 Tagen nach Erhalt zurück. Den Rückversand bezahlst du.'] },
			{ h: 'Eingesendete Geräte', p: ['Die Installation löscht alle Datenträger im Gerät vollständig. Sichere deine Daten, bevor du es verschickst. Für verlorene Daten haften wir nicht.', 'Bis das Paket bei uns ankommt, liegt das Risiko bei dir. Den Rückversand versichern wir. Lässt sich Neo auf dem Gerät nicht installieren, schicken wir es zurück und erstatten den Preis abzüglich CHF 15.00 für den Rückversand.'] },
			{ h: 'Backups und Datenschlüssel', p: ['Der Schlüssel zu deinen Backups liegt nur bei dir. Geht er verloren, kann niemand die Backups wiederherstellen. Nach dem Ende des Dienstes bleiben sie 30 Tage gespeichert und werden dann gelöscht. Prüfe regelmässig, ob sich ein Backup wiederherstellen lässt.'] },
			{ h: 'Erlaubte Nutzung', p: ['Nicht erlaubt sind: rechtswidrige Inhalte, Spam, Angriffe auf andere Systeme, Weiterverkauf von Zugängen und eine Nutzung, die den Dienst für andere stört. Zusätzlich gelten die Bedingungen des jeweiligen Anbieters. Bei einem schweren Verstoss können wir einen Dienst sofort sperren. Wir begründen das immer.'] },
			{ h: 'Verfügbarkeit und Haftung', p: ['Heimcloud wird von einem kleinen Verein betrieben. Wir garantieren keine bestimmte Verfügbarkeit. Unsere Haftung für leichte Fahrlässigkeit ist ausgeschlossen, soweit das Gesetz es erlaubt. Im Übrigen ist sie auf den Betrag begrenzt, den du in den letzten zwölf Monaten bezahlt hast.'] },
			{ h: 'Recht und Gerichtsstand', p: ['Es gilt Schweizer Recht. Gerichtsstand ist der Sitz des Vereins. Zwingende Gerichtsstände für Konsumentinnen und Konsumenten bleiben vorbehalten.'] }
		] }
	],
	en: [
		{ id: 'datenschutz', title: 'Privacy', items: [
			{ h: 'Controller', p: ['The Verein named above is responsible for the processing. The Swiss Federal Act on Data Protection (FADP) applies.'] },
			{ h: 'What we store', p: [
				'Orders: name, email address, delivery address, phone number for delivery, items ordered and payment status. We never see or store card numbers.',
				'Account: your services and connected Neo servers with their name, public SSH key, Neo version and time of the last report.',
				'AI credit: time, model, number of tokens and cost. We do not store questions or answers.',
				'We store the credentials for AirVPN, mail and the tunnel in encrypted form, because your box fetches them.'
			] },
			{ h: 'What we do not see', p: ['The data on your box stays on your box. The box encrypts backups itself and we do not have the key. For public access, our edge servers pass on encrypted traffic. They see IP addresses and domain names, not the content.'] },
			{ h: 'Who receives data from us', p: [
				'Stripe (payment), Swiss Post (shipping), Hosttech (domains: the details a registry requires), AirVPN (only a username we choose), rsync.net (encrypted backups), OpenRouter and the chosen language model (the content of your questions, without your name), the mail provider (your mail, if you use managed mail).',
				'Some of these companies process data outside Switzerland, for example in the USA or the EU. Do not use the AI credit for content that must not leave Switzerland.'
			] },
			{ h: 'How long', p: ['We keep receipts and accounting records for ten years, as the Swiss Code of Obligations requires. We delete unpaid orders after seven days. We delete backups 30 days after the service ends. We delete the rest when you ask us to close your account.'] },
			{ h: 'Cookies', p: ['We set three cookies: language, cart and sign-in. There are no analytics or advertising cookies and no third-party content on this website.'] },
			{ h: 'Your rights', p: ['You can ask for access, correction, a copy and deletion. An email is enough. You can also contact the Federal Data Protection and Information Commissioner (FDPIC).'] }
		] },
		{ id: 'agb', title: 'Terms and conditions', items: [
			{ h: 'Club membership and contract partner', p: [
				'Your contract is with the Verein named above. It is an association under Art. 60 ff. of the Swiss Civil Code (ZGB) and is not for profit.',
				'When you use Heimcloud club services, you automatically become a full member of the Verein under its statutes — with a voting right at the general assembly on the future of the club. The monthly and yearly fees for your chosen services are your club membership fee (Vereinsmitgliederbeitrag); there is no extra base fee. Ordering hardware or the mail-in service alone without club services does not create a recurring membership.'
			] },
			{ h: 'Prices and payment', p: ['All prices are final prices in Swiss francs. You pay in advance through Stripe. The contract — and Verein membership when booking club services — starts when the order is paid.'] },
			{ h: 'Membership fees and cancellation', p: ['Monthly and yearly membership fees renew for the same period until you cancel individual services or leave the club. You can cancel in your account at any time. The service then runs until the end of the paid period; once all club services end, your Verein membership ends at the end of the paid period as well. We do not refund a period that has already started. Domains are paid for one year, do not renew on their own, and can be moved to another registrar at any time via transfer (auth code).', 'AI credit is valid for the current calendar month and does not carry over.'] },
			{ h: 'Hardware and warranty', p: ['New hardware has a warranty of two years from delivery. If it is defective, we repair or replace the device or refund the price. Damage from drops, liquids, a wrong power supply or parts you fitted yourself is excluded.', 'We take back unused hardware within 14 days of receipt. You pay for the return parcel.'] },
			{ h: 'Devices you send in', p: ['The installation completely erases every drive in the device. Back up your data before you send it. We are not liable for lost data.', 'Until the parcel reaches us, the risk is yours. We insure the return parcel. If Neo cannot be installed on the device, we send it back and refund the price less CHF 15.00 for the return parcel.'] },
			{ h: 'Backups and keys', p: ['Only you have the key to your backups. If it is lost, nobody can restore them. After the service ends they are kept for 30 days and then deleted. Check regularly that a backup can be restored.'] },
			{ h: 'Acceptable use', p: ['Not allowed: illegal content, spam, attacks on other systems, reselling access, and use that disturbs the service for others. The terms of the respective provider apply as well. For a serious breach we can suspend a service at once. We always give the reason.'] },
			{ h: 'Availability and liability', p: ['Heimcloud is run by a small Verein. We do not guarantee a specific availability. Our liability for slight negligence is excluded as far as the law allows. Otherwise it is limited to the amount you paid in the last twelve months.'] },
			{ h: 'Law and jurisdiction', p: ['Swiss law applies. The place of jurisdiction is the seat of the Verein. Mandatory places of jurisdiction for consumers remain reserved. If the language versions differ, the German text applies.'] }
		] }
	]
};
