import { config } from '../config.ts';
import { record } from './log.ts';
import { NeedsAdmin, type BackupAccount, type BackupProvider } from './types.ts';

type Keys = { machine: string; key: string }[];

export class MockBackupProvider implements BackupProvider {
	mode = 'mock' as const;
	async provision(m: { slug: string }, quotaGb: number, keys: Keys): Promise<BackupAccount> {
		const acc: BackupAccount = { target: 'ssh', host: 'sandbox.rsync.invalid', username: `hc-${m.slug}`, extraOptions: '' };
		record('rsync.net', 'mock', 'provision', { member: m.slug, location: 'Zurich', quotaGb, authorized_keys: keys }, acc);
		return acc;
	}
	async remove(m: { slug: string }) {
		record('rsync.net', 'mock', 'delete account', { member: m.slug }, { ok: true });
	}
}

const keyList = (keys: Keys) => keys.map((k) => `# ${k.machine}\n${k.key}`).join('\n') || '(no Neo server is enrolled yet)';

/** rsync.net opens sub-accounts by email or in its account manager. It has no public API for it. */
export class RsyncNetProvider implements BackupProvider {
	mode = 'live' as const;
	async provision(m: { slug: string }, quotaGb: number, keys: Keys): Promise<BackupAccount> {
		throw new NeedsAdmin(`Open an rsync.net sub-account in Zurich for ${m.slug} with a ${quotaGb} GB quota. Put these keys in its .ssh/authorized_keys, then enter host and username here:\n\n${keyList(keys)}`);
	}
	async remove(m: { slug: string }) {
		throw new NeedsAdmin(`The 30 days are over. Delete the rsync.net sub-account of ${m.slug}, then mark this as done.`);
	}
}

/** A Neo server with services.backup-store. Clients are entries in its settings. */
export class BackupStoreProvider implements BackupProvider {
	mode = 'live' as const;
	async provision(m: { slug: string }, quotaGb: number, keys: Keys): Promise<BackupAccount> {
		throw new NeedsAdmin(`Add one client per server to services.backup-store on ${config().backupStore.url} (quota for ${m.slug}: ${quotaGb} GB), activate, then mark this as done:\n\n` +
			keys.map((k) => `[services.backup-store.clients.${m.slug}-${k.machine}]\nformat = "encrypted"\npublicKeys = ["${k.key}"]`).join('\n\n'));
	}
	async remove(m: { slug: string }) {
		throw new NeedsAdmin(`The 30 days are over. Remove the clients of ${m.slug} from the backup store and delete their data, then mark this as done.`);
	}
}
