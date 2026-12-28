<script lang="ts">
	import type { Lang, ServiceId } from '#lib/catalog.ts';
	import { SERVICE_ORDER } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	let { lang }: { lang: Lang } = $props();
	const t = $derived(dict[lang].home);
	const n = $derived(t.mapNodes);
	let chosen = $state<ServiceId>('streamproxy');

	// Row order in the drawing. `mid` is the part Heimcloud runs itself.
	const ROWS: ServiceId[] = ['streamproxy', 'vpn', 'llm', 'backup', 'mail'];
	const mid = $derived<Partial<Record<ServiceId, string>>>({ streamproxy: n.edge, llm: n.meter });
	const end = $derived<Record<ServiceId, string>>({ streamproxy: n.visitors, vpn: n.vpn, llm: n.llm, backup: n.backup, mail: n.mail });

	const wide = ROWS.map((id, i) => {
		const y = 60 + i * 92, port = 212 + i * 16;
		const trunk = i === 2 ? 0 : i === 0 || i === 4 ? 372 : 404;
		return { id, y, d: trunk ? `M268 ${port} H${trunk} V${y} H` : `M268 ${port} H` };
	});
	const tall = ROWS.map((id, i) => ({ id, y: 262 + i * 62, d: `M${104 - i * 15} 192 V${262 + i * 62} H` }));
</script>

<div class="map">
	<div class="list" role="group" aria-label={t.mapTitle}>
		{#each SERVICE_ORDER as id (id)}
			<div class={['item', { on: chosen === id }]}>
				<button type="button" aria-expanded={chosen === id} onclick={() => (chosen = id)}><i></i>{t.map[id].t}</button>
				{#if chosen === id}<p>{t.map[id].d}</p>{/if}
			</div>
		{/each}
	</div>

	<svg class="wide" viewBox="0 0 960 500" role="img" aria-label="{n.box} → {mid[chosen] ? `${mid[chosen]} → ` : ''}{end[chosen]}">
		<g class="house"><path d="M40 470 V170 L180 60 L320 170 V470 Z" /><path d="M20 470 H340 M20 186 L180 60 L340 186" /><path d="M250 115 V80 H278 V137" /></g>
		<text x="60" y="450" class="soft">{n.home}</text>
		{#each wide as r (r.id)}
			{const on = $derived(r.id === chosen)}
			<g class={['route', { on }]}>
				<path d="{r.d}{mid[r.id] ? 470 : 716}" pathLength="1" />
				{#if mid[r.id]}<path d="M640 {r.y} H716" pathLength="1" />{/if}
				{#if mid[r.id]}<rect x="470" y={r.y - 25} width="170" height="50" /><text x="555" y={r.y + 5} text-anchor="middle">{mid[r.id]}</text>{/if}
				<rect x="716" y={r.y - 25} width="226" height="50" /><text x="829" y={r.y + 5} text-anchor="middle">{end[r.id]}</text>
			</g>
		{/each}
		<g class="box"><rect x="92" y="196" width="176" height="96" /><path d="M108 212 h24 M108 220 h24 M108 228 h24" /><circle cx="110" cy="276" r="3" /><text x="180" y="253" text-anchor="middle">{n.box}</text></g>
	</svg>

	<svg class="tall" viewBox="0 0 360 540" role="img" aria-label="{n.box} → {mid[chosen] ? `${mid[chosen]} → ` : ''}{end[chosen]}">
		<g class="house"><path d="M22 216 V84 L118 20 L214 84 V216 Z" /><path d="M8 216 H228 M8 93 L118 20 L228 93" /></g>
		<text x="238" y="212" class="soft">{n.home}</text>
		{#each tall as r (r.id)}
			{const on = $derived(r.id === chosen)}
			<g class={['route', { on }]}>
				<path d="{r.d}{mid[r.id] ? 114 : 206}" pathLength="1" />
				{#if mid[r.id]}<path d="M190 {r.y} H206" pathLength="1" /><rect x="114" y={r.y - 21} width="76" height="42" /><text x="152" y={r.y + 4} text-anchor="middle" class="tiny">{r.id === 'llm' ? n.budget : 'Edge'}</text>{/if}
				<rect x="206" y={r.y - 21} width="148" height="42" /><text x="280" y={r.y + 4} text-anchor="middle" class="tiny">{end[r.id]}</text>
			</g>
		{/each}
		<g class="box"><rect x="36" y="122" width="164" height="70" /><circle cx="48" cy="180" r="3" /><text x="118" y="162" text-anchor="middle">{n.box}</text></g>
	</svg>
</div>

<style>
	.map { display: grid; grid-template-columns: minmax(16rem, 4fr) 8fr; gap: clamp(1.5rem, 4vw, 4rem); align-items: start; }
	.list { border-top: 1px solid var(--line-strong); }
	.item { border-bottom: 1px solid var(--line); }
	button { display: flex; align-items: center; gap: 0.75rem; width: 100%; min-height: 3.25rem; padding: 0; background: none; border: 0; font: 550 1.0625rem/1.3 var(--sans); letter-spacing: -0.015em; color: var(--graphite); text-align: left; cursor: pointer; }
	button:hover, .on button { color: var(--ink); }
	i { width: 1.125rem; height: 2px; background: var(--line-strong); transition: background 0.3s var(--ease), width 0.3s var(--ease); }
	.on i { background: var(--red); width: 1.75rem; }
	.item p { padding: 0 0 1.125rem; font-size: 0.9375rem; line-height: 1.55; color: var(--graphite); }
	svg { width: 100%; height: auto; fill: none; stroke: var(--line-strong); stroke-width: 1.25; }
	svg.tall { display: none; }
	.house path { stroke: var(--line-strong); }
	.house path:first-child { fill: var(--surface); stroke: none; }
	text { font: 500 15px var(--sans); fill: var(--ink); stroke: none; letter-spacing: -0.01em; }
	text.soft { fill: var(--graphite); font-size: 14px; }
	text.tiny { font-size: 12.5px; }
	.box rect { fill: var(--ink); stroke: var(--ink); }
	.box text { fill: #fff; }
	.box path { stroke: #6c727b; }
	.box circle { fill: var(--red); stroke: none; }
	.route rect { fill: var(--paper); }
	.route text { fill: var(--graphite); }
	.route.on rect { fill: var(--surface); stroke: var(--ink); }
	.route.on text { fill: var(--ink); font-weight: 600; }
	/* The one moving part of the site: the chosen route draws itself from the box outwards. */
	.route.on path { stroke: var(--red); stroke-width: 2.5; stroke-dasharray: 1; animation: draw 0.9s var(--ease) both; }
	.route.on path + path { animation-delay: 0.35s; }
	@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
	@media (prefers-reduced-motion: reduce) { .route.on path, .route.on path + path { animation: none; stroke-dasharray: none; } }
	@media (max-width: 60rem) { .map { grid-template-columns: 1fr; } }
	@media (max-width: 40rem) { svg.wide { display: none; } svg.tall { display: block; order: -1; } }
</style>
