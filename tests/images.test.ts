import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { APP_GROUPS } from '#lib/apps.ts';

const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|ts)$/.test(f));

test('every picture the pages use is in static/', () => {
	const used = new Set(files.flatMap((f) => readFileSync(join('src', f), 'utf8').match(/\/images\/[\w/-]+\.\w+/g) ?? []));
	for (const g of APP_GROUPS) for (const a of g.apps) used.add(`/images/icons/${a.icon}`);
	expect(used.size).toBeGreaterThan(12);
	expect([...used].filter((p) => !existsSync(join('static', p)))).toEqual([]);
});
