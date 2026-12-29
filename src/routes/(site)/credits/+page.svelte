<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { NEO_SERVICES } from '#lib/apps.ts';
	import { ASSETS, PARTNERS, PROJECTS } from '#lib/credits.ts';
	import { dict } from '#lib/i18n.ts';
	import { breadcrumbsSchema } from '#lib/seo.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.credits);
</script>

<Seo
	title="{t.title} · Heimcloud"
	description={t.lead}
	siteUrl={data.siteUrl}
	{lang}
	mode={data.mode}
	schema={breadcrumbsSchema(data.siteUrl, [{ name: 'Heimcloud', path: '/' }, { name: c.nav.credits, path: '/credits' }])}
/>
<div class="wrap page-head"><h1>{t.title}</h1><p class="lead">{t.lead}</p></div>

<div class="wrap body">
	<section aria-labelledby="projects">
		<h2 id="projects">{t.projects}</h2>
		<table>
			<thead><tr><th>{t.name}</th><th>{t.does}</th><th>{t.we}</th><th>{t.licence}</th></tr></thead>
			<tbody>
				{#each PROJECTS as p (p.name)}<tr><th scope="row"><a href={p.url}>{p.name}</a></th><td>{p.does[lang]}</td><td class="muted">{p.we[lang]}</td><td class="num"><a href={p.licenceUrl}>{p.licence}</a></td></tr>{/each}
			</tbody>
		</table>
	</section>
	<section aria-labelledby="partners">
		<h2 id="partners">{t.partners}</h2>
		<table>
			<thead><tr><th>{t.partner}</th><th>{t.does}</th><th>{t.we}</th><th></th></tr></thead>
			<tbody>
				{#each PARTNERS as p (p.name)}<tr><th scope="row"><a href={p.url}>{p.name}</a></th><td>{p.does[lang]}</td><td class="muted">{p.we[lang]}</td><td>{#if p.terms}<a href={p.terms}>{t.terms}</a>{/if}</td></tr>{/each}
			</tbody>
		</table>
	</section>
	<section aria-labelledby="apps">
		<h2 id="apps">{t.apps}</h2>
		<p class="apps-note">{t.appsLead(NEO_SERVICES.length)} <a href="/apps">{t.appsLink}</a></p>
	</section>
	<section aria-labelledby="assets">
		<h2 id="assets">{t.assets}</h2>
		<table>
			<thead><tr><th>{t.asset}</th><th>{t.author}</th><th>{t.use}</th><th>{t.licence}</th></tr></thead>
			<tbody>
				{#each ASSETS as a (a.url)}<tr><th scope="row"><a href={a.url}>{a.name[lang]}</a></th><td>{#if a.authorUrl}<a href={a.authorUrl}>{a.author}</a>{:else}{a.author}{/if}</td><td class="muted">{a.use[lang]}</td><td class="num"><a href={a.licenceUrl}>{a.licence}</a></td></tr>{/each}
			</tbody>
		</table>
		<p class="small muted icons">{t.icons}</p>
	</section>
	<section class="end">
		<div><h2>{t.ours}</h2><p>{t.oursText}</p></div>
		<div><h2>{t.font}</h2><p><a href="https://rsms.me/inter/">Inter</a> (Rasmus Andersson), <a href="https://www.jetbrains.com/lp/mono/">JetBrains Mono</a> (JetBrains). OFL-1.1.</p></div>
		<p class="small muted">{t.marks}</p>
	</section>
</div>

<style>
	.body { display: grid; gap: clamp(3rem, 6vw, 5rem); padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	h2 { margin-bottom: 1.25rem; font-size: 1.5rem; }
	table { table-layout: fixed; }
	th:first-child { width: 17%; } td:last-child, thead th:last-child { width: 14%; text-align: left; white-space: normal; }
	.apps-note { max-width: 68ch; font-size: 0.9375rem; color: var(--graphite); }
	.icons { margin-top: 1rem; }
	.end { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem 4rem; border-top: 1px solid var(--ink); padding-top: 2rem; }
	.end > p { grid-column: 1 / -1; }
	@media (max-width: 45rem) {
		thead { display: none; }
		tr { display: grid; gap: 0.25rem; padding: 1.125rem 0; border-bottom: 1px solid var(--line); }
		th:first-child, td, td:last-child { border: 0; padding: 0; width: auto; text-align: left; }
		.end { grid-template-columns: 1fr; }
	}
</style>
