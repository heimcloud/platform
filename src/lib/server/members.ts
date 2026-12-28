import type { Lang, ServiceId } from '#lib/catalog.ts';
import { config, isDev } from './config.ts';
import { sha256, token, uid } from './crypto.ts';
import { all, get, run, tx } from './db.ts';
import { login as countLogin } from './log.ts';
import { mails, send } from './mail.ts';
import { now } from './time.ts';

export interface Member { id: string; email: string; name: string; slug: string; lang: Lang; stripe_customer_id: string | null; notes: string; created_at: string }

const EMAIL = /^[^\s@<>"(),;:\\[\]]{1,64}@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i;
export const validEmail = (s: string): string | null => {
	const e = s.trim().toLowerCase();
	return e.length <= 200 && EMAIL.test(e) ? e : null;
};

/** Short name used for tunnels and accounts. Not derived from the email address, so it reveals nothing. */
function newSlug(): string {
	for (;;) {
		const s = `m${sha256(token()).slice(0, 7)}`;
		if (!get('SELECT 1 FROM members WHERE slug = ?', s)) return s;
	}
}
export const memberById = (id: string) => get<Member>('SELECT * FROM members WHERE id = ?', id);
export const memberByEmail = (email: string) => get<Member>('SELECT * FROM members WHERE email = ?', email);
export function ensureMember(email: string, name = '', lang: Lang = 'de'): Member {
	const found = memberByEmail(email);
	if (found) {
		// A checkout is not signed in, so it may fill an empty name but never change one.
		if (name && !found.name) run('UPDATE members SET name = ? WHERE id = ?', name, found.id);
		return memberById(found.id)!;
	}
	const id = uid('mem');
	run('INSERT INTO members (id, email, name, slug, lang, created_at) VALUES (?,?,?,?,?,?)', id, email, name, newSlug(), lang, now());
	return memberById(id)!;
}

export async function requestLogin(email: string, lang: Lang): Promise<{ sent: boolean; link?: string }> {
	run('DELETE FROM login_tokens WHERE expires_at < ?', now());
	const raw = token('', 32);
	run('INSERT INTO login_tokens (token_hash, email, expires_at) VALUES (?,?,?)', sha256(raw), email, new Date(Date.now() + 20 * 60000).toISOString());
	const link = `${config().siteUrl}/account/verify?token=${raw}`;
	const known = !!memberByEmail(email);
	// Unknown addresses get no mail in production. The page says the same either way.
	const sent = known || isDev() ? await send({ to: email, ...mails.login(lang), link, secretLink: true }) : true;
	return isDev() ? { sent, link } : { sent };
}

const SESSION_DAYS = 30;
export function consumeLogin(raw: string, lang: Lang): { session: string; maxAge: number } | null {
	return tx(() => {
		const t = get<{ email: string }>('SELECT email FROM login_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?', sha256(raw), now());
		if (!t) {
			countLogin('magic-link', false, undefined, 'expired or used');
			return null;
		}
		run('UPDATE login_tokens SET used_at = ? WHERE token_hash = ?', now(), sha256(raw));
		const m = ensureMember(t.email, '', lang);
		const session = token('hcs_', 32);
		run('INSERT INTO sessions (token_hash, member_id, created_at, expires_at) VALUES (?,?,?,?)', sha256(session), m.id, now(), new Date(Date.now() + SESSION_DAYS * 864e5).toISOString());
		countLogin('magic-link', true, m.id);
		return { session, maxAge: SESSION_DAYS * 86400 };
	});
}
export const sessionMember = (raw: string | undefined): Member | null =>
	(raw && get<Member>('SELECT m.* FROM sessions s JOIN members m ON m.id = s.member_id WHERE s.token_hash = ? AND s.expires_at > ?', sha256(raw), now())) || null;
export const endSession = (raw: string) => run('DELETE FROM sessions WHERE token_hash = ?', sha256(raw));

export interface Entitlement {
	id: string; member_id: string; order_id: string | null; service: ServiceId; plan: string; price: number; interval: 'month' | 'year';
	status: 'active' | 'past_due' | 'cancelling' | 'ended'; period_end: string | null; stripe_subscription_id: string | null; stripe_item_id: string | null; source: string;
}
export const entitlements = (memberId: string) => all<Entitlement>("SELECT * FROM entitlements WHERE member_id = ? AND status <> 'ended' ORDER BY created_at", memberId);
export const entitled = (memberId: string, service: ServiceId) =>
	get<Entitlement>("SELECT * FROM entitlements WHERE member_id = ? AND service = ? AND status <> 'ended'", memberId, service);
