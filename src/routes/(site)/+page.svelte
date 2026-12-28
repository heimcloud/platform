<script lang="ts">
	import BoxDrawing from '#lib/components/BoxDrawing.svelte';
	import Diagram from '#lib/components/Diagram.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { PLANS, TLDS } from '#lib/catalog.ts';
	let { data } = $props();
	const c = $derived(dict[data.lang]);
	const t = $derived(c.home);
	const yr = $derived(` ${c.common.year}`), mo = $derived(` ${c.common.month}`);
	const rows = $derived([
		{ t: c.club.s.streamproxy.t, d: t.does.streamproxy, who: 'Heimcloud', p: [chf(PLANS['streamproxy-year'].price) + yr] },
		{ t: c.club.s.llm.t, d: t.does.llm, who: 'OpenRouter, Heimcloud', p: [chf(PLANS['llm-month'].price) + mo] },
		{ t: 'AirVPN', d: t.does.vpn, who: 'AirVPN', p: [chf(PLANS['vpn-year'].price) + yr, chf(PLANS['vpn-month'].price) + mo] },
		{ t: c.club.s.backup.t, d: t.does.backup, who: 'rsync.net', p: [chf(PLANS['backup-250'].price) + mo, chf(PLANS['backup-1000'].price) + mo, chf(PLANS['backup-2000'].price) + mo] },
		{ t: 'Managed Mail', d: t.does.mail, who: 'Migadu / Purelymail', p: [chf(PLANS['mail-month'].price) + mo, chf(PLANS['mail-year'].price) + yr] },
		{ t: 'Domain', d: t.does.domain, who: 'Hosttech', p: [`.ch ${chf(TLDS.ch.price)}${yr}`] }
	]);
</script>

<svelte:head><title>{t.title}</title><meta name="description" content={t.lead} /></svelte:head>

<section class="hero">
	<div class="wrap grid">
		<div class="words">
			<h1>{#each t.h1 as part (part)}<span>{part}</span> {/each}</h1>
			<p class="lead">{t.lead}</p>
			<div class="row">
				<a class="btn primary" href="/hardware">{t.cta}</a>
				<a class="btn quiet" href="#map">{t.cta2}</a>
			</div>
		</div>
		<div class="drawing"><BoxDrawing lang={data.lang} /></div>
	</div>
</section>

<section class="section wrap" aria-labelledby="paths">
	<h2 id="paths">{t.pathsTitle}</h2>
	<ul class="paths">
		{#each t.paths as p (p.href)}
			<li><a href={p.href}><h3>{p.t}</h3><p>{p.d}</p><span class="num">{p.p}</span><Icon name="arrow" size={22} /></a></li>
		{/each}
	</ul>
</section>

<section class="section tint" id="map" aria-labelledby="map-title">
	<div class="wrap">
		<div class="intro"><h2 id="map-title">{t.mapTitle}</h2><p class="muted">{t.mapLead}</p></div>
		<Diagram lang={data.lang} />
	</div>
</section>

<section class="section wrap" aria-labelledby="prices">
	<div class="intro"><h2 id="prices">{t.priceTitle}</h2><p class="muted">{t.priceLead}</p></div>
	<div class="table-scroll" role="region" aria-labelledby="prices" tabindex="-1">
		<table class="prices">
			<thead><tr><th>{t.priceHead.service}</th><th>{t.priceHead.does}</th><th>{t.priceHead.who}</th><th class="num">{t.priceHead.price}</th></tr></thead>
			<tbody>
				{#each rows as r (r.t)}
					<tr><th scope="row">{r.t}</th><td class="muted">{r.d}</td><td class="who">{r.who}</td><td class="num">{#each r.p as p (p)}<span>{p}</span>{/each}</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="split">
		<h2>{t.splitTitle}</h2>
		<div><h3>{t.others}</h3><ul>{#each t.othersList as x (x)}<li>{x}</li>{/each}</ul></div>
		<div><h3>{t.ours}</h3><ul>{#each t.oursList as x (x)}<li>{x}</li>{/each}</ul></div>
		<p><a href="/credits">{t.creditsLink}</a></p>
	</div>
</section>

<style>
	.hero { border-bottom: 1px solid var(--line); }
	.grid { display: grid; grid-template-columns: 7fr 5fr; }
	.words { display: grid; gap: 1.75rem; align-content: center; padding: clamp(3rem, 7vw, 6.5rem) clamp(1.5rem, 4vw, 4rem) clamp(3rem, 7vw, 6.5rem) 0; }
	.words h1 { max-width: 15ch; }
	.words h1 span { display: block; text-wrap: balance; }
	.drawing { border-left: 1px solid var(--line); padding: 2rem 0 2rem clamp(1rem, 3vw, 2.5rem); display: grid; align-content: center; }
	.paths { margin-top: 2rem; border-top: 1px solid var(--ink); }
	.paths a { display: grid; grid-template-columns: 4fr 6fr 13rem 1.5rem; gap: 0.5rem 2rem; align-items: baseline; padding: 1.75rem 0; border-bottom: 1px solid var(--line-strong); text-decoration: none; transition: background 0.25s var(--ease); }
	.paths h3 { font-size: clamp(1.375rem, 2.4vw, 1.75rem); letter-spacing: -0.025em; }
	.paths p { color: var(--graphite); max-width: 52ch; }
	.paths .num { text-align: right; }
	.paths a :global(svg) { align-self: center; transition: transform 0.35s var(--ease), color 0.2s; }
	.paths a:hover { background: var(--surface); }
	.paths a:hover :global(svg) { transform: translateX(0.35rem); color: var(--red); }
	.tint { background: #fcfbf9; border-block: 1px solid var(--line); }
	.intro { display: grid; grid-template-columns: 6fr 6fr; gap: 1rem 3rem; align-items: end; margin-bottom: clamp(2rem, 4vw, 3.25rem); }
	.prices td:nth-child(2) { max-width: 46ch; }
	.prices .num span { display: block; }
	.who { white-space: nowrap; }
	.split { display: grid; grid-template-columns: 4fr 4fr 4fr; gap: 2rem 3rem; margin-top: clamp(3.5rem, 7vw, 6rem); }
	.split li { padding: 0.6rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; }
	.split h3 { margin-bottom: 0.9rem; }
	.split p { grid-column: 2 / -1; }
	@media (max-width: 60rem) {
		.grid, .intro, .split { grid-template-columns: 1fr; }
		.words { padding-right: 0; padding-bottom: 2rem; }
		.drawing { border-left: 0; border-top: 1px solid var(--line); padding: 1.5rem 0; max-width: 34rem; }
		.split p { grid-column: 1; }
	}
	@media (max-width: 45rem) {
		.paths a { grid-template-columns: 1fr 1.5rem; }
		.paths p, .paths .num { grid-column: 1; text-align: left; }
		.paths a :global(svg) { grid-column: 2; grid-row: 1; }
		.prices thead { display: none; }
		.prices tr { display: grid; padding: 1rem 0; border-bottom: 1px solid var(--line); }
		.prices :is(th, td) { border: 0; padding: 0.1rem 0; text-align: left; white-space: normal; }
	}
</style>
