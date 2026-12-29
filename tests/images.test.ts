import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { APPS, NEO_SERVICES } from '#lib/apps.ts';

const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|ts)$/.test(f));

test('every picture the pages use is in static/', () => {
	const used = new Set(files.flatMap((f) => readFileSync(join('src', f), 'utf8').match(/(?<!\w)\/images\/[\w/-]+\.\w+/g) ?? []));
	for (const a of Object.values(APPS)) used.add(`/images/icons/${a.icon}`);
	for (const s of NEO_SERVICES) used.add(s.icon);
	expect(used.size).toBeGreaterThan(50);
	expect([...used].filter((p) => !existsSync(join('static', p)))).toEqual([]);
});

test('texts follow Swiss spelling: ss, never the sharp s', () => {
	expect(files.filter((f) => readFileSync(join('src', f), 'utf8').includes('ß'))).toEqual([]);
});
