<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { dict } from '#lib/i18n.ts';
	let { data, children } = $props();
	const t = $derived(dict[data.lang]);
	$effect(() => {
		document.documentElement.lang = data.lang === 'de' ? 'de-CH' : 'en';
	});
</script>

<svelte:head>
	<link rel="canonical" href="{data.siteUrl}{page.url.pathname}" />
</svelte:head>
{#if data.mode === 'dev'}
	<div class="sandbox no-print" role="note">{t.sandbox}</div>
{/if}
{@render children()}

<style>
	.sandbox { background: var(--amber); color: #fff; font-family: var(--mono); font-size: 0.8125rem; line-height: 1.45; padding: 0.5rem var(--gutter); text-align: center; }
</style>
