import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { config } from './config.ts';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const token = (prefix = '', bytes = 24) => prefix + randomBytes(bytes).toString('base64url');
export const hmac = (label: string, value: string) => createHmac('sha256', config().sessionSecret).update(`${label}:${value}`).digest();

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Short code people can read out: no 0/O, 1/I. */
export const code = (n: number) => [...randomBytes(n)].map((b) => ALPHABET[b % 32]).join('');
export const uid = (prefix: string) => `${prefix}_${randomBytes(9).toString('base64url').replace(/[-_]/g, 'x')}`;

export function same(a: string, b: string): boolean {
	return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

// Provider passwords and keys are sealed at rest, so a copied database or
// backup does not contain them in plain text.
const key = () => Buffer.from(hkdfSync('sha256', config().sessionSecret, 'heimcloud', 'sealed-columns', 32));
export function seal(plain: string): string {
	const iv = randomBytes(12);
	const c = createCipheriv('aes-256-gcm', key(), iv);
	return `v1.${Buffer.concat([iv, c.update(plain, 'utf8'), c.final(), c.getAuthTag()]).toString('base64')}`;
}
export function unseal(sealed: string): string {
	if (sealed === '') return '';
	const raw = Buffer.from(sealed.replace(/^v1\./, ''), 'base64');
	const d = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
	d.setAuthTag(raw.subarray(-16));
	try {
		return Buffer.concat([d.update(raw.subarray(12, -16)), d.final()]).toString('utf8');
	} catch {
		throw new Error('A stored secret cannot be opened. The session secret was changed since it was saved.');
	}
}

/** Header value SWAG adds on /admin after the login. Must match swag.nix. */
export const adminHeader = () => sha256(`${config().sessionSecret}`);
