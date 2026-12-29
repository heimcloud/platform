<script lang="ts">
	import { page } from '$app/state';
	import type { Lang } from '#lib/catalog.ts';
	import { safeJsonLd } from '#lib/seo.ts';

	interface Props {
		title: string;
		description: string;
		siteUrl: string;
		lang: Lang;
		mode: 'dev' | 'prod';
		noindex?: boolean;
		type?: 'website' | 'article';
		image?: string;
		imageAlt?: string;
		schema?: object | object[];
	}
	let { title, description, siteUrl, lang, mode, noindex = false, type = 'website', image, imageAlt, schema }: Props = $props();
	const img = $derived(image ?? `/images/og-${lang}.png`);
	const alt = $derived(
		imageAlt ?? (lang === 'de' ? 'Heimcloud: Dein eigener Server zuhause — gebaut auf Neo' : 'Heimcloud: Your own server at home — built on Neo')
	);
	const canonical = $derived(`${siteUrl}${page.url.pathname}`);
	const robots = $derived(noindex || mode === 'dev' ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1');
	const schemas = $derived(schema ? (Array.isArray(schema) ? schema : [schema]) : []);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content={robots} />
	<meta property="og:site_name" content="Heimcloud" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={lang === 'de' ? 'de_CH' : 'en_GB'} />
	<meta property="og:locale:alternate" content={lang === 'de' ? 'en_GB' : 'de_CH'} />
	<meta property="og:image" content="{siteUrl}{img}" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content="{siteUrl}{img}" />
	<meta name="twitter:image:alt" content={alt} />
	{#each schemas as s, i (i)}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<script type="application/ld+json">${safeJsonLd(s)}</script>`}
	{/each}
</svelte:head>
