<script lang="ts">
	import { APPS } from '#lib/apps.ts';
	import { ASSETS, PARTNERS, PROJECTS } from '#lib/credits.ts';
	import { dict } from '#lib/i18n.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const t = $derived(dict[lang].credits);
</script>

<svelte:head><title>{t.title} · Heimcloud</title><meta name="description" content={t.lead} /></svelte:head>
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
		<ul class="apps">
			{#each Object.values(APPS) as a (a.name)}<li><img src="/images/icons/{a.icon}" alt="" width="28" height="28" loading="lazy" /><a href={a.url}>{a.name}</a><a class="num" href={a.licenceUrl}>{a.licence}</a></li>{/each}
		</ul>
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
	.apps { display: grid; grid-template-columns: repeat(3, 1fr); column-gap: clamp(1.5rem, 4vw, 3.5rem); border-top: 1px solid var(--line-strong); }
	.apps li { display: grid; grid-template-columns: 1.75rem 1fr auto; gap: 0.875rem; align-items: center; min-height: 3.25rem; border-bottom: 1px solid var(--line); font-size: 0.9375rem; }
	.apps img { width: 1.75rem; height: 1.75rem; object-fit: contain; }
	.icons { margin-top: 1rem; }
	.end { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem 4rem; border-top: 1px solid var(--ink); padding-top: 2rem; }
	.end > p { grid-column: 1 / -1; }
	@media (max-width: 45rem) {
		.apps { grid-template-columns: 1fr; }
		thead { display: none; }
		tr { display: grid; gap: 0.25rem; padding: 1.125rem 0; border-bottom: 1px solid var(--line); }
		th:first-child, td, td:last-child { border: 0; padding: 0; width: auto; text-align: left; }
		.end { grid-template-columns: 1fr; }
	}
</style>
