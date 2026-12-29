<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { dict } from '#lib/i18n.ts';
	import { LEGAL } from '#lib/legal.ts';
	import { breadcrumbsSchema } from '#lib/seo.ts';
	let { data } = $props();
	const de = $derived(data.lang === 'de');
	const t = $derived(dict[data.lang].legal);
	const sections = $derived(LEGAL[data.lang]);
	const desc = $derived(
		de
			? 'Impressum, Datenschutz (DSG) und Allgemeine Geschäftsbedingungen des Vereins Heimcloud nach Art. 60 ff. ZGB.'
			: 'Legal notice, privacy policy (Swiss FADP) and terms and conditions of the Heimcloud Verein (Art. 60 ff. ZGB).'
	);
</script>

<Seo
	title="{t.title} · Heimcloud"
	description={desc}
	siteUrl={data.siteUrl}
	lang={data.lang}
	mode={data.mode}
	schema={breadcrumbsSchema(data.siteUrl, [{ name: 'Heimcloud', path: '/' }, { name: t.title, path: '/legal' }])}
/>
<div class="wrap page-head"><h1>{t.title}</h1><p class="muted">{t.draft}</p></div>
<div class="wrap cols">
	<nav aria-label={t.title}><a href="#impressum">{de ? 'Impressum' : 'Legal notice'}</a>{#each sections as s (s.id)}<a href="#{s.id}">{s.title}</a>{/each}</nav>
	<div class="text">
		<section id="impressum">
			<h2>{de ? 'Impressum' : 'Legal notice'}</h2>
			<address>{data.verein.name}{#if data.verein.address}<br />{#each data.verein.address.split('\n') as l, i (i)}{l}<br />{/each}{:else}<br />{/if}<a href="mailto:{data.verein.email}">{data.verein.email}</a></address>
			{#if !data.verein.address}<p class="note warn">{de ? 'Die Postadresse des Vereins folgt vor der Eröffnung des Shops.' : 'The postal address of the Verein will be added before the shop opens.'}</p>{/if}
			<p>{de ? 'Verein nach Art. 60 ff. des Schweizerischen Zivilgesetzbuches (ZGB), nicht gewinnorientiert.' : 'Association under Art. 60 ff. of the Swiss Civil Code (ZGB), not for profit.'}</p>
		</section>
		{#each sections as s (s.id)}
			<section id={s.id}><h2>{s.title}</h2>{#each s.items as i (i.h)}<h3>{i.h}</h3>{#each i.p as p (p)}<p>{p}</p>{/each}{/each}</section>
		{/each}
	</div>
</div>

<style>
	.cols { display: grid; grid-template-columns: minmax(12rem, 3fr) 9fr; gap: 2rem 4rem; padding-bottom: 6rem; }
	nav { display: grid; gap: 0.6rem; align-content: start; position: sticky; top: 2rem; align-self: start; font-size: 0.9375rem; }
	section { padding-bottom: 3rem; scroll-margin-top: 2rem; }
	section + section { border-top: 1px solid var(--ink); padding-top: 2rem; }
	h2 { margin-bottom: 1.25rem; }
	h3 { margin: 2rem 0 0.5rem; }
	address { font-style: normal; margin-bottom: 1rem; }
	.note { margin-bottom: 1rem; }
	@media (max-width: 60rem) { .cols { grid-template-columns: 1fr; } nav { position: static; } }
</style>
