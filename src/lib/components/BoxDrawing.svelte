<script lang="ts">
	import type { Lang } from '#lib/catalog.ts';
	let { lang }: { lang: Lang } = $props();
	const t = $derived(
		lang === 'de'
			? { label: 'Schema einer Heimcloud-Box mit Anschlüssen', disk: 'SSD oder HDD', net: 'Ethernet zum Router', power: 'Netzteil', os: 'Neo auf NixOS', fan: 'ohne Lüfter' }
			: { label: 'Schematic of a Heimcloud box and its connectors', disk: 'SSD or HDD', net: 'Ethernet to your router', power: 'Power supply', os: 'Neo on NixOS', fan: 'no fan' }
	);
</script>

<svg viewBox="0 0 520 470" role="img" aria-label={t.label} fill="none" stroke="#111316" stroke-width="1.5" stroke-linejoin="round">
	<!-- lid -->
	<path d="M60 205 L250 120 L460 178 L272 272 Z" fill="#fff" />
	<!-- heat-sink fins -->
	<path stroke-width="1" d="M80.1 204.1L270.8 264.0M94.3 197.7L284.9 257.0M108.6 191.3L299.0 249.9M122.8 184.9L313.1 242.9M137.1 178.4L327.2 235.9M151.3 172.0L341.3 228.9M165.6 165.6L355.4 221.9M179.8 159.2L369.6 214.9M194.0 152.8L383.7 207.8M208.3 146.4L397.8 200.8M222.5 140.0L411.9 193.8M236.8 133.6L426.0 186.8M251.0 127.2L440.1 179.8" />
	<path d="M60 205 v62 L272 338 v-66 Z" fill="#fff" />
	<path d="M272 272 v66 L460 240 v-62 Z" fill="#f1efe9" />
	<!-- front connectors -->
	<path d="M84 228 l44 14.6 v26 l-44 -14.6 Z M138 246 l44 14.6 v26 l-44 -14.6 Z" fill="#111316" />
	<path d="M93 237 l26 8.6 v8 l-26 -8.6 Z M147 255 l26 8.6 v8 l-26 -8.6 Z" fill="#f8f7f4" stroke="none" />
	<path d="M196 270 l30 10 v11 l-30 -10 Z" fill="#111316" />
	<circle cx="246" cy="292" r="7" fill="#fff" /><circle cx="246" cy="292" r="2.2" fill="#111316" />
	<circle cx="70" cy="222" r="3" fill="#d62828" stroke="none" />
	<!-- side drive bay -->
	<path d="M296 281 L436 208 v24 L296 306 Z" fill="#fff" /><path d="M306 285 l24 -12.5" />
	<!-- cables -->
	<path d="M106 262 C106 330 60 330 60 392" /><path d="M246 299 C246 350 214 356 214 392" />
	<!-- leaders -->
	<g stroke="#555b64" stroke-width="1">
		<path d="M250 152 V54 H262" /><path d="M418 230 V334" />
	</g>
	<g fill="#111316" stroke="none" font-family="var(--mono)" font-size="14">
		<text x="270" y="50">{t.os}</text><text x="270" y="68" fill="#555b64">{t.fan}</text>
		<text x="436" y="352" text-anchor="end">{t.disk}</text>
		<text x="20" y="414">{t.net}</text><text x="190" y="440">{t.power}</text>
	</g>
	<path d="M214 392 V424" stroke-width="1" stroke="#555b64" /><path d="M60 392 V400" stroke-width="1" stroke="#555b64" />
</svg>

<style>
	svg { width: 100%; height: auto; display: block; }
	@media (max-width: 40rem) { svg g[font-size] { font-size: 17px; } }
</style>
