import nodemailer from 'nodemailer';
import type { Lang } from '#lib/catalog.ts';
import { config, isDev } from './config.ts';
import { all, get, run } from './db.ts';
import { logger } from './log.ts';
import { now } from './time.ts';

const log = logger('mail');
export interface Mail { to: string; subject: string; body: string; link?: string; secretLink?: boolean }

/** Sends a mail and records it. Returns false when it could not be handed over. */
export async function send(m: Mail): Promise<boolean> {
	const { smtp } = config();
	// Sign-in links are only kept readable in the sandbox inbox.
	const hide = m.secretLink && !isDev();
	const text = m.link ? `${m.body}\n\n${m.link}\n` : `${m.body}\n`;
	const save = (status: string, error?: string) =>
		run('INSERT INTO outbox (recipient, subject, body, link, status, error, created_at) VALUES (?,?,?,?,?,?,?)', m.to, m.subject, m.body, hide ? null : m.link, status, error, now());
	if (!smtp.host) {
		save(isDev() ? 'sandbox' : 'failed', isDev() ? undefined : 'No mail server is configured.');
		if (!isDev()) log.error('mail not sent: no SMTP server configured', { subject: m.subject });
		return isDev();
	}
	try {
		await nodemailer.createTransport({
			host: smtp.host, port: smtp.port, secure: smtp.port === 465,
			requireTLS: smtp.port === 587 && smtp.user !== '',
			auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
			connectionTimeout: 15000, socketTimeout: 20000
		}).sendMail({ from: smtp.from, to: m.to, subject: m.subject, text });
		save('sent');
		return true;
	} catch (e) {
		save('failed', (e as Error).message);
		log.error('mail not sent', { err: e, subject: m.subject });
		return false;
	}
}

export const inbox = (limit = 50) => all('SELECT * FROM outbox ORDER BY id DESC LIMIT ?', limit);
export const failedMails = () => get<{ n: number }>("SELECT COUNT(*) AS n FROM outbox WHERE status = 'failed' AND created_at > ?", new Date(Date.now() - 7 * 864e5).toISOString())!.n;

const bye: Record<Lang, string> = {
	de: '\n\nFreundliche Grüsse\nHeimcloud Verein',
	en: '\n\nKind regards\nHeimcloud Verein'
};
const tpl = (subject: Text2, body: Text2) => (lang: Lang) => ({ subject: subject[lang], body: body[lang] + bye[lang] });
type Text2 = Record<Lang, string>;

export const mails = {
	login: tpl(
		{ de: 'Dein Anmeldelink für Heimcloud', en: 'Your Heimcloud sign-in link' },
		{ de: 'Mit diesem Link meldest du dich an. Er gilt 20 Minuten und nur einmal. Hast du ihn nicht angefordert? Dann ignoriere diese Mail.', en: 'Use this link to sign in. It is valid for 20 minutes and works once. If you did not ask for it, ignore this email.' }
	),
	paid: (id: string, kind: string, total: string) => tpl(
		{ de: `Bestellung ${id} ist bezahlt`, en: `Order ${id} is paid` },
		{
			de: `Danke. Wir haben ${total} für die Bestellung ${id} erhalten.\n` + { kit: 'Wir bestellen jetzt die Teile, bauen deine Box und melden uns, sobald sie verschickt ist.', 'mail-in': 'Sichere zuerst alle Daten, denn wir löschen die Disk. Drucke dann den Begleitschein aus, lege ihn zu deinem Gerät ins Paket und schicke es uns.', digital: 'Wir richten deine Dienste ein. Wie weit wir sind, siehst du in deinem Konto.' }[kind],
			en: `Thank you. We received ${total} for order ${id}.\n` + { kit: 'We now order the parts, build your box and write again when it ships.', 'mail-in': 'First back up all your data, because we erase the drive. Then print the packing slip, put it in the parcel with your device and send it to us.', digital: 'We are setting up your services. You can follow the progress in your account.' }[kind]
		}
	),
	shipped: (id: string, tracking: string) => tpl(
		{ de: `Bestellung ${id} ist unterwegs`, en: `Order ${id} is on its way` },
		{ de: `Dein Paket ist bei der Schweizer Post. Sendungsnummer: ${tracking}`, en: `Your parcel is with Swiss Post. Tracking number: ${tracking}` }
	),
	received: (id: string) => tpl(
		{ de: `Dein Gerät ist angekommen (${id})`, en: `Your device has arrived (${id})` },
		{ de: 'Wir installieren Neo, testen das Gerät und schicken es dir zurück.', en: 'We install Neo, test the device and send it back to you.' }
	),
	domainRenewal: (domain: string, date: string) => tpl(
		{ de: `${domain} läuft am ${date} ab`, en: `${domain} expires on ${date}` },
		{ de: `Die Domain ${domain} ist bis ${date} bezahlt. Verlängere sie in deinem Konto, wenn du sie behalten willst. Wir verlängern sie nicht ungefragt.`, en: `The domain ${domain} is paid until ${date}. Renew it in your account if you want to keep it. We never renew it without asking.` }
	),
	paymentFailed: tpl(
		{ de: 'Deine Zahlung hat nicht geklappt', en: 'Your payment did not go through' },
		{ de: 'Der Betrag für dein Abo konnte nicht abgebucht werden. Prüfe bitte dein Zahlungsmittel. Deine Dienste laufen vorerst weiter.', en: 'We could not collect the payment for your subscription. Please check your payment method. Your services keep running for now.' }
	),
	serviceEnded: (service: string, backup: boolean) => tpl(
		{ de: `${service} ist beendet`, en: `${service} has ended` },
		{ de: `Dein Abo für ${service} ist abgelaufen.` + (backup ? ' Wir behalten deine verschlüsselten Backups noch 30 Tage und löschen sie danach.' : ''), en: `Your subscription for ${service} has ended.` + (backup ? ' We keep your encrypted backups for 30 more days and then delete them.' : '') }
	)
};
