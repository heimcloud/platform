import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { config } from './config.ts';
import { MIGRATIONS } from './migrations.ts';

type Param = string | number | bigint | boolean | null | undefined;
let handle: DatabaseSync | null = null;
let statements = new Map<string, StatementSync>();
let depth = 0;

export function openDb(path: string): DatabaseSync {
	if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
	const d = new DatabaseSync(path);
	d.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
	const from = (d.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
	if (from > MIGRATIONS.length) throw new Error(`Database is at version ${from}, but this build only knows ${MIGRATIONS.length}. Run the newer version.`);
	for (let i = from; i < MIGRATIONS.length; i++) {
		d.exec('BEGIN IMMEDIATE');
		try {
			d.exec(MIGRATIONS[i]);
			d.exec(`PRAGMA user_version = ${i + 1}`);
			d.exec('COMMIT');
		} catch (e) {
			d.exec('ROLLBACK');
			throw e;
		}
	}
	return d;
}

export const db = (): DatabaseSync => (handle ??= openDb(config().dbPath));
export function closeDb() {
	handle?.close();
	handle = null;
	statements = new Map();
}

function prep(sql: string): StatementSync {
	const d = db();
	let s = statements.get(sql);
	if (!s) statements.set(sql, (s = d.prepare(sql)));
	return s;
}
const bind = (p: Param[]) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));

export const all = <T = any>(sql: string, ...p: Param[]): T[] => (prep(sql).all(...bind(p)) as object[]).map((r) => ({ ...r }) as T);
export const get = <T = any>(sql: string, ...p: Param[]): T | undefined => {
	const r = prep(sql).get(...bind(p));
	return r ? ({ ...r } as T) : undefined;
};
export const run = (sql: string, ...p: Param[]): number => Number(prep(sql).run(...bind(p)).changes);

/** Runs `fn` in a transaction; nested calls join through a savepoint. `fn` must be synchronous. */
export function tx<T>(fn: () => T): T {
	const d = db();
	const name = `sp${depth}`;
	d.exec(depth === 0 ? 'BEGIN IMMEDIATE' : `SAVEPOINT ${name}`);
	depth++;
	try {
		const r = fn();
		depth--;
		d.exec(depth === 0 ? 'COMMIT' : `RELEASE ${name}`);
		return r;
	} catch (e) {
		depth--;
		d.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO ${name}; RELEASE ${name}`);
		throw e;
	}
}

export function setting<T>(key: string, fallback: T): T {
	const r = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
	return r ? (JSON.parse(r.value) as T) : fallback;
}
export const saveSetting = (key: string, value: unknown) =>
	run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, JSON.stringify(value));
