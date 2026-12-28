<script lang="ts">
	import { page } from '$app/state';
	import { dict } from '#lib/i18n.ts';
	let { data, form } = $props();
	const t = $derived(dict[data.lang].login);
</script>

<svelte:head><title>{t.verify} · Heimcloud</title><meta name="referrer" content="same-origin" /></svelte:head>
<div class="wrap narrow">
	<h1>{t.verify}</h1>
	{#if form?.expired}
		<p class="note bad" role="alert">{t.expired}</p>
		<p><a class="btn" href="/account/login">{t.title}</a></p>
	{:else}
		<p class="lead">{t.verifyText}</p>
		<form method="POST"><input type="hidden" name="token" value={page.url.searchParams.get('token') ?? ''} /><button class="btn primary">{t.go}</button></form>
	{/if}
</div>

<style>
	.narrow { display: grid; gap: 1.5rem; justify-items: start; padding-block: clamp(3rem, 8vw, 6rem); }
</style>
