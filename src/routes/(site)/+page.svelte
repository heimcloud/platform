<script lang="ts">
	import BoxDrawing from '#lib/components/BoxDrawing.svelte';
	import Credit from '#lib/components/Credit.svelte';
	import Diagram from '#lib/components/Diagram.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Reasons from '#lib/components/Reasons.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import { APPS, USES } from '#lib/apps.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { PLANS, TLDS } from '#lib/catalog.ts';
	import { homeFaqSchema, websiteSchema } from '#lib/seo.ts';
	let { data } = $props();
	const c = $derived(dict[data.lang]);
	const t = $derived(c.home);
	const yr = $derived(` ${c.common.year}`), mo = $derived(` ${c.common.month}`);
	const rows = $derived([
		{ t: c.club.s.streamproxy.t, d: t.does.streamproxy, who: 'Heimcloud', p: [chf(PLANS['streamproxy-year'].price) + yr] },
		{ t: c.club.s.llm.t, d: t.does.llm, who: 'OpenRouter, Heimcloud', p: [chf(PLANS['llm-month'].price) + mo] },
		{ t: c.club.s.vpn.t, d: t.does.vpn, who: 'AirVPN', p: [chf(PLANS['vpn-year'].price) + yr, chf(PLANS['vpn-month'].price) + mo] },
		{ t: c.club.s.backup.t, d: t.does.backup, who: 'rsync.net', p: [chf(PLANS['backup-250'].price) + mo, chf(PLANS['backup-500'].price) + mo, chf(PLANS['backup-1000'].price) + mo, chf(PLANS['backup-2000'].price) + mo] },
		{ t: 'Managed Mail', d: t.does.mail, who: 'Migadu / Purelymail', p: [chf(PLANS['mail-month'].price) + mo, chf(PLANS['mail-year'].price) + yr] },
		{ t: 'Domain', d: t.does.domain, who: 'Hosttech', p: [`.ch ${chf(TLDS.ch.price)}${yr}`] }
	]);
</script>

<Seo title={t.title} description={t.lead} siteUrl={data.siteUrl} lang={data.lang} mode={data.mode} schema={[websiteSchema(data.siteUrl, data.lang), homeFaqSchema(data.lang)]} />

<section class="hero">
	<div class="wrap grid">
		<div class="words">
			<h1>{#each t.h1 as part (part)}<span>{part}</span> {/each}</h1>
			<p class="lead">{t.lead}</p>
			<div class="row">
				<a class="btn primary" href="/hardware">{t.cta}</a>
				<a class="btn quiet" href="#neo">{t.cta2}</a>
			</div>
		</div>
		<div class="showcase"><Shot shot="services" lang={data.lang} eager>{t.shot}</Shot></div>
	</div>
</section>

<section class="section tint" id="neo" aria-labelledby="neo-title">
	<div class="wrap">
		<div class="built">
			<div class="about">
				<img src="/images/neo-logo.svg" alt="" width="144" height="144" />
				<h2 id="neo-title">{t.neoTitle}</h2>
				<p class="lead">{t.neoLead}</p>
				<p>{t.neoRole}</p>
				<div class="row">
					<a class="btn solid" href="https://github.com/madebydamo/neo">{t.neoLink}<Icon name="external" size={16} /></a>
					<a class="badge" href="https://github.com/madebydamo/neo/blob/master/LICENSE">{t.neoBadge}</a>
				</div>
				<p class="mono"><a href="https://github.com/madebydamo/neo">github.com/madebydamo/neo</a></p>
			</div>
			<Shot shot="guides" lang={data.lang}>{t.neoGuides}</Shot>
		</div>
		<div class="gallery">
			{#each ['app', 'versioning', 'access'] as const as id (id)}
				<article><Shot shot={id} lang={data.lang} /><div><h3>{t.neo[id].t}</h3><p class="muted">{t.neo[id].d}</p></div></article>
			{/each}
		</div>
	</div>
</section>

<section class="section wrap" aria-labelledby="apps">
	<div class="intro"><h2 id="apps">{t.appsTitle}</h2><p class="muted">{t.appsLead}</p></div>
	<ul class="uses">
		{#each USES as u (u.title.en)}
			<li>
				<span class="icons">{#each u.apps as a (a)}<img src="/images/icons/{APPS[a].icon}" alt="" width="44" height="44" loading="lazy" />{/each}</span>
				<div>
					<h3>{u.title[data.lang]}</h3>
					<p class="by-app">{u.apps.map((a) => APPS[a].name).join(' & ')}</p>
					<p>{u.text[data.lang]}</p>
					<p class="small muted">{t.replaces} {u.instead[data.lang]}</p>
				</div>
			</li>
		{/each}
	</ul>
	<p class="more">{t.appsMore} <a href="/apps">{t.appsAll}</a> {t.appsHermes}</p>
</section>

<section class="section wrap start" aria-labelledby="paths">
	<div class="drawing"><BoxDrawing lang={data.lang} /></div>
	<div>
		<h2 id="paths">{t.pathsTitle}</h2>
		<ul class="paths">
			{#each t.paths as p (p.href)}
				<li><a href={p.href}><h3>{p.t}</h3><p>{p.d}</p><span class="num">{p.p}</span><Icon name="arrow" size={22} /></a></li>
			{/each}
		</ul>
	</div>
</section>

<section class="verein" id="verein" aria-labelledby="verein-title">
	<img src="/images/photos/swiss-alps.jpg" alt="" width="1920" height="1083" loading="lazy" decoding="async" />
	<div class="wrap"><h2 id="verein-title">{t.vereinTitle}</h2><p>{t.verein}</p></div>
	<p class="wrap by">{t.vereinPhoto} <Credit photo="alps" lang={data.lang} /></p>
</section>
<div class="wrap reasons"><Reasons lang={data.lang} /><p><a href="/club">{t.whyClub}</a></p></div>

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
</section>

<section class="section wrap">
	<div class="split">
		<h2>{t.splitTitle}</h2>
		<div><h3>{t.others}</h3><ul>{#each t.othersList as x (x)}<li>{x}</li>{/each}</ul></div>
		<div><h3>{t.ours}</h3><ul>{#each t.oursList as x (x)}<li>{x}</li>{/each}</ul></div>
		<p><a href="/credits">{t.creditsLink}</a></p>
	</div>
</section>

<style>
	.hero { border-bottom: 1px solid var(--line); }
	.grid { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(2rem, 4vw, 4rem); align-items: center; padding-block: clamp(2.5rem, 5vw, 4.5rem); }
	.words { display: grid; gap: 1.75rem; }
	.words h1 { font-size: clamp(2.25rem, 3.5vw, 3.125rem); }
	.words h1 span { display: block; text-wrap: balance; }
	/* On a wide screen the picture uses part of the page margin. */
	.showcase { margin-right: calc(-1 * clamp(0rem, (100vw - var(--wide)) / 2 - var(--gutter), 8rem)); }
	#neo, #verein { scroll-margin-top: 1rem; }
	.built { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(2rem, 4vw, 4rem); align-items: center; }
	.about { display: grid; gap: 1.25rem; justify-items: start; }
	.about img { width: clamp(6rem, 11vw, 9rem); height: auto; margin-left: -0.5rem; }
	.about h2 { font-size: clamp(2rem, 4vw, 3rem); letter-spacing: -0.035em; }
	.about p { margin: 0; }
	.about .row { gap: 0.75rem 1.25rem; margin-top: 0.25rem; }
	.solid { background: var(--ink); color: var(--surface); }
	.solid:hover { background: #000; }
	.badge { display: inline-flex; align-items: center; min-height: 2rem; padding: 0.25rem 0.75rem; border-radius: 3px; background: var(--pine-tint); color: #114a33; font-size: 0.875rem; font-weight: 550; text-decoration: none; }
	.badge:hover { text-decoration: underline; }
	.gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.5rem clamp(1.5rem, 3vw, 2.75rem); margin-top: clamp(2.5rem, 5vw, 4.5rem); }
	article { display: grid; gap: 1.25rem; align-content: start; }
	article > div { display: grid; gap: 0.5rem; align-content: start; }
	.uses { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 clamp(1.5rem, 3vw, 2.75rem); }
	.uses li { display: grid; gap: 1.125rem; align-content: start; padding: 1.5rem 0 2.25rem; border-top: 1px solid var(--line-strong); }
	.uses li > div { display: grid; gap: 0.5rem; align-content: start; }
	.uses p { margin: 0; }
	.uses .by-app { order: -1; font-size: 0.875rem; font-weight: 550; color: var(--graphite); }
	.uses .small { margin-top: 0.25rem; }
	.icons { display: flex; gap: 0.75rem; }
	.icons img { width: 2.75rem; height: 2.75rem; object-fit: contain; }
	.more { padding-top: 1.25rem; border-top: 1px solid var(--line-strong); max-width: none; }
	.reasons { padding-block: clamp(2rem, 4vw, 3rem) clamp(3.5rem, 8vw, 6.5rem); display: grid; gap: 2rem; }
	.start { display: grid; grid-template-columns: 4fr 8fr; gap: clamp(2rem, 5vw, 4.5rem); align-items: center; }
	.paths { margin-top: 2rem; border-top: 1px solid var(--ink); }
	.paths a { display: grid; grid-template-columns: 5fr 6fr 1.5rem; gap: 0.5rem 2rem; align-items: baseline; padding: 1.75rem 0; border-bottom: 1px solid var(--line-strong); text-decoration: none; transition: background 0.25s var(--ease); }
	.paths h3 { font-size: clamp(1.375rem, 2.4vw, 1.75rem); letter-spacing: -0.025em; }
	.paths p { color: var(--graphite); max-width: 52ch; }
	.paths .num { grid-column: 2; }
	.paths a :global(svg) { grid-area: 1 / 3 / span 2; align-self: center; transition: transform 0.35s var(--ease), color 0.2s; }
	.paths a:hover { background: var(--surface); }
	.paths a:hover :global(svg) { transform: translateX(0.35rem); color: var(--red); }
	.tint { background: #fcfbf9; border-block: 1px solid var(--line); }
	.intro { display: grid; grid-template-columns: 6fr 6fr; gap: 1rem 3rem; align-items: end; margin-bottom: clamp(2rem, 4vw, 3.25rem); }
	.prices td:nth-child(2) { max-width: 46ch; }
	.prices .num span { display: block; }
	.who { white-space: nowrap; }
	.split { display: grid; grid-template-columns: 4fr 4fr 4fr; gap: 2rem 3rem; }
	/* The dark cloud in the upper half of the photo carries the text; the shade only evens it out. */
	.verein { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-height: 38rem; color: #fff; background: var(--ink); isolation: isolate; }
	.verein img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 45%; z-index: -2; }
	.verein::before { content: ''; position: absolute; inset: 0; background: linear-gradient(rgb(17 19 22 / 0.6), rgb(17 19 22 / 0.35) 38%, transparent 50%, transparent 82%, rgb(17 19 22 / 0.7)); z-index: -1; }
	.verein > div { display: grid; grid-template-columns: 6fr 6fr; gap: 1rem 3rem; padding-top: clamp(2.5rem, 5vw, 4rem); }
	.verein > div p { font-size: 1.125rem; }
	.by { max-width: calc(var(--wide) + 2 * var(--gutter)); margin-block: 0 1rem; font-size: 0.8125rem; }
	.by :global(a) { text-decoration-color: rgb(255 255 255 / 0.5); }
	.split li { padding: 0.6rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; }
	.split h3 { margin-bottom: 0.9rem; }
	.split p { grid-column: 2 / -1; }
	@media (max-width: 60rem) {
		.grid, .intro, .split, .start, .built, .verein > div { grid-template-columns: minmax(0, 1fr); }
		.uses, .gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.drawing { max-width: 26rem; }
		.split p { grid-column: 1; }
	}
	@media (max-width: 45rem) {
		.paths a { grid-template-columns: 1fr 1.5rem; }
		.paths p, .paths .num { grid-column: 1; }
		.paths a :global(svg) { grid-area: 1 / 2; }
		.uses, .gallery { grid-template-columns: minmax(0, 1fr); }
		.uses li { grid-template-columns: 2.75rem minmax(0, 1fr); padding-block: 1.25rem 1.5rem; }
		.icons { flex-direction: column; }
		/* Too narrow for text on the cloud: the photo follows below it. */
		.verein { min-height: 0; padding-top: 0; }
		.verein > div { padding-bottom: 2rem; }
		.verein img { position: static; order: 1; height: auto; aspect-ratio: 4 / 3; object-position: 35% 70%; }
		.verein::before { display: none; }
		.by { order: 2; margin-top: 0.875rem; }
		.prices thead { display: none; }
		.prices tr { display: grid; padding: 1rem 0; border-bottom: 1px solid var(--line); }
		.prices :is(th, td) { border: 0; padding: 0.1rem 0; text-align: left; white-space: normal; }
	}
</style>
