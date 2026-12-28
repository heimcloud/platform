import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { all, closeDb, get, openDb, run, saveSetting, setting, tx } from '../src/lib/server/db.ts';
import { MIGRATIONS } from '../src/lib/server/migrations.ts';
import { seal, unseal } from '../src/lib/server/crypto.ts';
import { loadConfig, setConfig } from '../src/lib/server/config.ts';
import { chf, parseChf } from '../src/lib/money.ts';
import { addMonths, zonedToUtc } from '../src/lib/server/time.ts';
import { fresh } from './setup.ts';

let dir = '';
beforeEach(() => void (dir = fresh()));

test('migrates a new file, uses WAL, and keeps data on the next start', () => {
	saveSetting('x', { a: 1 });
	expect(get('PRAGMA journal_mode')).toEqual({ journal_mode: 'wal' });
	expect(get('PRAGMA user_version')).toEqual({ user_version: MIGRATIONS.length });
	expect(get('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
	closeDb();
	expect(setting('x', null)).toEqual({ a: 1 });
});
test('refuses a database from a newer version', () => {
	get('SELECT 1');
	const d = openDb(join(dir, 'other.sqlite'));
	d.exec('PRAGMA user_version = 999');
	d.close();
	expect(() => openDb(join(dir, 'other.sqlite'))).toThrow(/newer version/);
});
test('a failed transaction leaves nothing, and an inner one only undoes itself', () => {
	expect(() => tx(() => { saveSetting('a', 1); throw new Error('no'); })).toThrow('no');
	expect(all('SELECT * FROM settings')).toEqual([]);
	tx(() => {
		saveSetting('outer', 1);
		try { tx(() => { saveSetting('inner', 1); throw new Error('no'); }); } catch { /* expected */ }
	});
	expect(all('SELECT key FROM settings')).toEqual([{ key: 'outer' }]);
	expect(run('DELETE FROM settings')).toBe(1);
});
test('sealed values open again, and not with another secret', () => {
	const s = seal('geheim ✓');
	expect(s).not.toContain('geheim');
	expect(unseal(s)).toBe('geheim ✓');
	setConfig(loadConfig({ PLATFORM_MODE: 'dev', PLATFORM_DB_PATH: join(dir, 'platform.sqlite'), SESSION_SECRET: 'another-secret-another-secret-another' }));
	expect(() => unseal(s)).toThrow(/session secret was changed/);
});
test('the sandbox ignores a live Stripe key, production insists on a session secret', () => {
	const dev = loadConfig({ PLATFORM_MODE: 'dev', PLATFORM_DB_PATH: join(dir, 'p.sqlite'), STRIPE_SECRET_KEY: 'sk_live_abc' });
	expect(dev.stripe).toMatchObject({ secretKey: '', refusedLiveKey: true });
	expect(() => loadConfig({ PLATFORM_MODE: 'prod', PLATFORM_DB_PATH: join(dir, 'p.sqlite') })).toThrow(/SESSION_SECRET/);
});
test('money and dates', () => {
	expect(chf(1234567)).toBe('CHF 12’345.67');
	expect(chf(-5)).toBe('−CHF 0.05');
	expect(parseChf("1'234.5")).toBe(123450);
	expect(parseChf('12.345')).toBeNull();
	expect(addMonths('2028-02-29T00:00:00.000Z', 12)).toBe('2029-02-28T00:00:00.000Z');
	expect(addMonths('2027-01-31T00:00:00.000Z', 1)).toBe('2027-02-28T00:00:00.000Z');
	expect(zonedToUtc('2027-07-01', '09:00').toISOString()).toBe('2027-07-01T07:00:00.000Z');
	expect(zonedToUtc('2027-01-01', '09:00').toISOString()).toBe('2027-01-01T08:00:00.000Z');
});
