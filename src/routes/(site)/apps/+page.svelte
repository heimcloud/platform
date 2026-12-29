<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { APP_CATEGORIES, NEO_SERVICE_BY_ID, NEO_SERVICES } from '#lib/apps.ts';
	import { dict } from '#lib/i18n.ts';
	import { appsSchema, breadcrumbsSchema } from '#lib/seo.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.apps);
	let query = $state(page.url.searchParams.get('q') ?? '');
	let cat = $state<string>('all');

	const catLabel = (k: string) => (t.cats as Record<string, string>)[k] ?? k;
	const hermesIcon = NEO_SERVICE_BY_ID.hermes?.icon ?? '/images/neo-logo.svg';
	const q = $derived(query.trim().toLowerCase());
	const matches = $derived(
		NEO_SERVICES.filter((s) => {
			if (cat !== 'all' && s.category !== cat) return false;
			if (!q) return true;
			const hay = [s.name, s.id, s.tagline, s.description, ...s.replaces, s.licence, s.category, catLabel(s.category)].join(' ').toLowerCase();
			return q.split(/\s+/).every((part) => hay.includes(part));
		})
	);
	const counts = $derived(
		Object.fromEntries(APP_CATEGORIES.map((k) => [k, NEO_SERVICES.filter((s) => s.category === k).length])) as Record<string, number>
	);
</script>

<Seo
	title="{t.title} · Heimcloud"
	description={t.lead(NEO_SERVICES.length)}
	siteUrl={data.siteUrl}
	{lang}
	mode={data.mode}
	schema={[appsSchema(data.siteUrl, lang), breadcrumbsSchema(data.siteUrl, [{ name: 'Heimcloud', path: '/' }, { name: c.nav.apps, path: '/apps' }])]}
/>

<div class="wrap page-head">
	<h1>{t.title}</h1>
	<p class="lead">{t.lead(NEO_SERVICES.length)}</p>
</div>

<section class="wrap hermes" aria-labelledby="hermes-note">
	<div class="panel banner">
		<img src={hermesIcon} alt="" width="52" height="52" />
		<div>
			<h2 id="hermes-note">{t.hermesTitle}</h2>
			<p>{t.hermesText}</p>
		</div>
	</div>
</section>

<section class="wrap catalog" aria-label={t.title}>
	<div class="controls">
		<label class="search">
			<span class="visually-hidden">{t.searchLabel}</span>
			<input type="search" bind:value={query} placeholder={t.searchPh} autocomplete="off" />
		</label>
		<div class="pills" role="group" aria-label={t.filterLabel}>
			<button type="button" class={['pill', { on: cat === 'all' }]} aria-pressed={cat === 'all'} onclick={() => (cat = 'all')}>{t.all} <span class="num">{NEO_SERVICES.length}</span></button>
			{#each APP_CATEGORIES as k (k)}
				<button type="button" class={['pill', { on: cat === k }]} aria-pressed={cat === k} onclick={() => (cat = k)}>{catLabel(k)} <span class="num">{counts[k]}</span></button>
			{/each}
		</div>
		<p class="small muted count" aria-live="polite">
			{t.showing(matches.length, NEO_SERVICES.length)}
			{#if query || cat !== 'all'}
				· <button type="button" class="link" onclick={() => { query = ''; cat = 'all'; }}>{t.reset}</button>
			{/if}
		</p>
	</div>

	{#if matches.length}
		<ul class="grid">
			{#each matches as s (s.id)}
				<li>
					<div class="top">
						<img src={s.icon} alt="" width="36" height="36" loading="lazy" />
						<div class="title">
							<h3><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}<Icon name="external" size={14} /></a></h3>
							<span class="cat">{catLabel(s.category)}</span>
						</div>
					</div>
					<p class="desc">{s.tagline}</p>
					<div class="meta small">
						{#if s.replaces.length}<span class="muted">{c.home.replaces} {s.replaces.join(', ')}</span>{:else}<span></span>{/if}
						<span class="lic">
							<a class="num" href={s.licenceUrl} target="_blank" rel="noopener noreferrer">{s.licence}</a>
							{#if !s.openSource}<span class="partial" title={s.licenseNote || t.partialHint}>{t.partial}</span>{/if}
						</span>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="panel none">
			<p><strong>{t.emptyTitle(query)}</strong></p>
			<p class="muted">{t.emptyHint}</p>
			<p><button type="button" class="btn sm quiet" onclick={() => { query = ''; cat = 'all'; }}>{t.reset}</button></p>
		</div>
	{/if}

	<div class="cta panel">
		<div>
			<h2>{t.ctaTitle}</h2>
			<p class="muted">{t.ctaText}</p>
		</div>
		<div class="row">
			<a class="btn primary" href="/hardware">{c.home.cta}<Icon name="arrow" /></a>
			<a class="btn quiet" href="/club">{c.nav.club}</a>
		</div>
	</div>
</section>

<style>
	.hermes { padding-bottom: 2rem; }
	.banner { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 1.25rem; align-items: start; background: var(--surface); border-color: var(--ink); }
	.banner img { width: 3.25rem; height: 3.25rem; object-fit: contain; }
	.banner h2 { font-size: 1.25rem; margin-bottom: 0.4rem; }
	.banner p { font-size: 0.9375rem; color: var(--graphite); max-width: 72ch; }
	.catalog { display: grid; gap: 1.75rem; padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.controls { display: grid; gap: 1rem; }
	.search input { max-width: 34rem; }
	.pills { display: flex; flex-wrap: wrap; gap: 0.45rem; }
	.pill { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.25rem; padding: 0.3rem 0.75rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--surface); color: var(--ink); font: 500 0.875rem/1.2 var(--sans); cursor: pointer; transition: background 0.15s var(--ease), border-color 0.15s var(--ease), color 0.15s var(--ease); }
	.pill:hover { border-color: var(--ink); }
	.pill.on { background: var(--ink); border-color: var(--ink); color: var(--paper); }
	.pill .num { font-size: 0.75rem; opacity: 0.7; }
	.count { margin: 0; }
	.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-top: 1px solid var(--ink); }
	.grid li { display: grid; gap: 0.75rem; align-content: start; padding: 1.25rem 1.5rem 1.25rem 0; border-bottom: 1px solid var(--line); }
	.grid li:nth-child(2n) { padding-left: 1.5rem; padding-right: 0; border-left: 1px solid var(--line); }
	.top { display: flex; gap: 0.875rem; align-items: center; }
	.top img { width: 2.25rem; height: 2.25rem; object-fit: contain; flex: none; }
	.title { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.25rem 0.75rem; width: 100%; min-width: 0; }
	.title h3 { font-size: 1.0625rem; }
	.title h3 a { display: inline-flex; align-items: center; gap: 0.3rem; text-decoration: none; }
	.title h3 a:hover { text-decoration: underline; text-decoration-color: var(--red); }
	.title h3 a :global(svg) { color: var(--graphite); opacity: 0.7; }
	.cat { font-size: 0.75rem; color: var(--graphite); white-space: nowrap; }
	.desc { font-size: 0.9375rem; color: var(--graphite); line-height: 1.5; max-width: 58ch; }
	.meta { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.35rem 1rem; margin-top: auto; }
	.lic { display: inline-flex; align-items: center; gap: 0.45rem; }
	.lic a { font-size: 0.8125rem; color: var(--graphite); }
	.partial { padding: 0.1rem 0.35rem; border-radius: 2px; background: var(--amber-tint); color: var(--amber-ink); font-size: 0.6875rem; font-weight: 600; }
	.none { display: grid; gap: 0.75rem; justify-items: start; }
	.cta { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.25rem 2rem; margin-top: 1rem; }
	.cta h2 { font-size: 1.375rem; margin-bottom: 0.35rem; }
	@media (max-width: 52rem) {
		.grid { grid-template-columns: 1fr; }
		.grid li, .grid li:nth-child(2n) { padding: 1.15rem 0; border-left: 0; }
	}
	@media (max-width: 40rem) {
		.banner { grid-template-columns: 1fr; }
	}
</style>
