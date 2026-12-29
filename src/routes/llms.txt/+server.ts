import type { RequestHandler } from './$types';
import { NEO_SERVICES } from '#lib/apps.ts';
import { BOX_FROM, FLASH_PRICE, PLANS, RESTORE_PRICE, TLDS } from '#lib/catalog.ts';
import { chf } from '#lib/money.ts';
import { config } from '#lib/server/config.ts';

export const GET: RequestHandler = () => {
	const { siteUrl, verein } = config();
	const body = `# Heimcloud

> Heimcloud is a non-profit Swiss Verein (Art. 60 ff. ZGB) that makes self-hosting with the open-source Neo homeserver (github.com/madebydamo/neo) simple for households in Switzerland and Liechtenstein.

## Key Facts
- Legal form: Non-profit Swiss association (Verein nach Art. 60 ff. ZGB), no shareholders, no venture capital.
- Membership & voting rights: Booking any recurring Club service automatically makes you a voting member of the Verein; monthly and yearly fees are your membership contribution (Vereinsmitgliederbeitrag) with no extra base fee.
- Ownership: Hardware, data, and open-source software belong 100% to the user. Any service can be cancelled anytime, and domains can be transferred out (Auth-Code) at any time.
- Software: Runs on Neo (MIT license, built on NixOS) with ${NEO_SERVICES.length} built-in self-hosted apps. Missing apps can be added as Neo plugins using the built-in Hermes AI assistant.
- Ready-made boxes: From ${chf(BOX_FROM)} (ZimaBlade NAS Kit 8 GB / 16 GB with SATA SSDs and up to 2 bays, or Compact x86 Mini-PC 16 GB with NVMe), 2-year warranty, PostPac Priority CH/LI shipping.
- Mail-in installation: ${chf(FLASH_PRICE)} flat fee to install Neo on your own x86-64 mini PC (unlocked BIOS/UEFI required; Windows BitLocker is wiped). Optional existing Neo backup restore: + ${chf(RESTORE_PRICE)} on both new boxes and mail-in devices.
- Club services (optional):
  - Public Access (fixed public IP via Swiss edge gateway): ${chf(PLANS['streamproxy-year'].price)} / year
  - AI Credit for Hermes (OpenRouter, hard monthly cap): ${chf(PLANS['llm-month'].price)} / month
  - VPN (own AirVPN account, up to 5 devices, per-machine forwarded port): ${chf(PLANS['vpn-year'].price)} / year or ${chf(PLANS['vpn-month'].price)} / month
  - Offsite Backup (encrypted restic/ZFS on rsync.net Zurich; free peer-to-peer alternative via Neo's built-in Backup Store): ${chf(PLANS['backup-250'].price)} (250 GB) to ${chf(PLANS['backup-2000'].price)} (2 TB) / month
  - Managed Mail (Migadu / Purelymail + SnappyMail webmail on Neo): ${chf(PLANS['mail-month'].price)} / month or ${chf(PLANS['mail-year'].price)} / year
  - Domains (via Swiss registrar Hosttech, never auto-renewed without asking, transferable anytime): from ${chf(TLDS.ch.price)} / year (.ch)
- Contact: ${verein.email}

## Pages
- [Home](${siteUrl}/): Overview of Heimcloud, Neo, pricing, and why we are a Swiss Verein
- [Hardware Configurator](${siteUrl}/hardware): Ready-made ZimaBlade NAS Kits and Mini-PCs with Neo pre-installed
- [Mail-in Flash Service](${siteUrl}/flash-service): Send in your own x86-64 mini PC for Neo installation and optional backup restore
- [Club Services & Domains](${siteUrl}/club): Public Access, AI credit, VPN, Offsite Backup, Managed Mail, and domain registration
- [All ${NEO_SERVICES.length} Built-in Neo Apps](${siteUrl}/apps): Searchable directory of every built-in service with licenses and Hermes plugin info
- [Who Does What / Credits](${siteUrl}/credits): Full attribution of upstream open-source projects, commercial partners, and assets
- [Legal Notice, Privacy & Terms](${siteUrl}/legal): Swiss FADP privacy policy and Verein terms

## Full Machine-Readable Reference
- [Complete Heimcloud Reference (Markdown)](${siteUrl}/llms-full.txt): Full hardware specs, service pricing, all ${NEO_SERVICES.length} Neo apps, upstream credits, and terms
`;
	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
