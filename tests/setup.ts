import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, setConfig } from '../src/lib/server/config.ts';
import { closeDb } from '../src/lib/server/db.ts';
import { ensureMember } from '../src/lib/server/members.ts';
import { startEntitlement } from '../src/lib/server/provision.ts';
import type { PlanId } from '../src/lib/catalog.ts';

export function fresh(env: Record<string, string> = {}) {
	closeDb();
	const dir = mkdtempSync(join(tmpdir(), 'hc-platform-'));
	setConfig(loadConfig({ PLATFORM_MODE: 'dev', PLATFORM_DB_PATH: join(dir, 'platform.sqlite'), SITE_URL: 'https://dev.heimcloud.site', SESSION_SECRET: 'test-secret-test-secret-test-secret', ...env }));
	return dir;
}
export function member(email = 'mia@example.org', plans: PlanId[] = []) {
	const m = ensureMember(email, 'Mia', 'de');
	for (const p of plans) startEntitlement({ memberId: m.id, plan: p, source: 'manual' });
	return m;
}
