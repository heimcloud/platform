import type { RequestHandler } from './$types';
import { NEO_SERVICES } from '#lib/apps.ts';
import { FLASH_PRICE, HARDWARE, PLANS, RESTORE_PRICE, SHIPPING_CHF15, STORAGE, TLDS } from '#lib/catalog.ts';
import { PARTNERS, PROJECTS } from '#lib/credits.ts';
import { chf } from '#lib/money.ts';
import { config } from '#lib/server/config.ts';

export const GET: RequestHandler = () => {
	const { siteUrl, verein } = config();
	const hwLines = Object.entries(HARDWARE).map(
		([id, h]) =>
			`- **${h.name.en}** (\`${id}\`): Base ${chf(h.price)} · ${h.bays} bay(s) · Recommended drive: ${STORAGE[h.defaultStorage].name.en} (+ ${chf(STORAGE[h.defaultStorage].price)}) · Specs: ${h.specs.en.join(', ')} · Options: ${h.storage.map((s) => `${STORAGE[s].name.en} (${STORAGE[s].price ? chf(STORAGE[s].price) : 'CHF 0.00'})`).join(', ')}`
	);
	const planLines = Object.entries(PLANS).map(
		([id, p]) => `- **${p.name.en}** (\`${id}\`): ${chf(p.price)} / ${p.interval}`
	);
	const tldLines = Object.entries(TLDS).map(([tld, p]) => `\`.${tld}\` (${chf(p.price)}/yr)`).join(', ');
	const appLines = NEO_SERVICES.map(
		(s) =>
			`- **${s.name}** [${s.category}] (${s.licence}${s.openSource ? '' : ', includes closed-source parts'}): ${s.tagline}${s.replaces.length ? ` Replaces: ${s.replaces.join(', ')}.` : ''} ${s.url}`
	);
	const projectLines = PROJECTS.map((p) => `- **${p.name}** (${p.licence}): ${p.does.en} Our role: ${p.we.en} ${p.url}`);
	const partnerLines = PARTNERS.map((p) => `- **${p.name}**: ${p.does.en} Our role: ${p.we.en} ${p.url}`);

	const body = `# Heimcloud — Complete Reference

URL: ${siteUrl}
Entity: ${verein.name} (Swiss non-profit Verein under Art. 60 ff. ZGB)
Contact: ${verein.email}
Region served: Switzerland (CH) and Liechtenstein (LI)

## Mission & Club Structure
Heimcloud makes private, open-source self-hosting accessible to non-technical people using Neo (github.com/madebydamo/neo, MIT-licensed NixOS homeserver).
- Non-profit Swiss Verein with no shareholders and no venture capital.
- Booking any recurring Club service automatically grants full voting membership in the Verein (Stimmrecht at the general assembly). Monthly and yearly service fees are the Vereinsmitgliederbeitrag; there is no extra base fee.
- Ordering hardware or the mail-in service alone without Club services does not create a recurring membership.
- Hardware, data, and open-source software belong 100% to the member. Any service can be cancelled at any time.

## Hardware Kits (${siteUrl}/hardware)
Shipping within CH/LI: ${chf(SHIPPING_CHF15)} (PostPac Priority). Warranty: 2 years on new hardware.
Optional existing Neo backup restore before shipping: + ${chf(RESTORE_PRICE)} (when ordered with a drive).
Ordering without a drive ("Eigene Disk" / "Bring my own drive") ships hardware only without Neo pre-installed.

${hwLines.join('\n')}

## Mail-in Installation Service (${siteUrl}/flash-service)
- Price: ${chf(FLASH_PRICE)} flat fee (includes Neo installation, heimcloud/club plugin setup, hardware/network/temperature/reboot QA, and insured PostPac Priority return shipping; customer pays inbound postage).
- Optional existing Neo backup restore: + ${chf(RESTORE_PRICE)}.
- Requirements: x86-64 CPU (Intel/AMD), at least 4 GB RAM (8 GB recommended), Ethernet port, SSD/NVMe >= 64 GB with power supply, BIOS/UEFI not locked with a password. Windows BitLocker is not a blocker because the drive is wiped completely.

## Club Services & Domains (${siteUrl}/club)
${planLines.join('\n')}

### Important Service Notes
- **Public Access (Öffentlicher Zugang):** Neo requires a fixed public IP address (via this service, your own VPS, or router port forwarding). Traffic is end-to-end TLS encrypted and decrypted only on the user's own Neo box.
- **AI Credit for Hermes:** CHF 5.00 monthly budget with hard stop (no surprise bills), optional CHF 5.00 or CHF 10.00 top-ups. Heimcloud continuously selects fast, capable, cost-effective models via OpenRouter.
- **VPN:** Dedicated AirVPN account for up to 5 devices; each enrolled Neo server automatically receives WireGuard keys and a dedicated remote forwarded port.
- **Offsite Backup & Free Peer-to-Peer Alternative:** Nightly client-side encrypted backups stored at rsync.net in Zurich (only the user holds the key). Users who own two Neo boxes or have friends/family with Neo can back up to each other for free using Neo's built-in **Backup Store** service without buying a paid backup plan.
- **Domains:** Registered via Swiss registrar Hosttech, configured automatically for Neo, never auto-renewed without explicit confirmation (30-day reminder). Members can request a domain transfer (Auth-Code) at any time when cancelling or moving to another registrar. Supported TLDs: ${tldLines}.

## All ${NEO_SERVICES.length} Built-in Neo Apps (${siteUrl}/apps)
In addition to these ${NEO_SERVICES.length} built-in services, the built-in **Hermes AI assistant** can build and install practically any other self-hosted app as a Neo plugin (complete with HTTPS, Tinyauth login, and backups).

${appLines.join('\n')}

## Upstream Open-Source Projects (${siteUrl}/credits)
${projectLines.join('\n')}

## Commercial Partners (${siteUrl}/credits)
${partnerLines.join('\n')}
`;
	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
