<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
	const de = $derived(page.data.lang !== 'en');
	const text = $derived(
		page.status === 404
			? de ? 'Diese Seite gibt es nicht.' : 'This page does not exist.'
			: page.status === 403
				? de ? 'Diese Seite gehört nicht zu deinem Konto.' : 'This page does not belong to your account.'
				: de ? 'Auf unserem Server ist etwas schiefgegangen.' : 'Something went wrong on our server.'
	);
	const next = $derived(page.status >= 500 ? (de ? 'Lade die Seite in einer Minute neu.' : 'Reload the page in a minute.') : de ? 'Prüfe die Adresse oder beginne auf der Startseite.' : 'Check the address or start from the home page.');
</script>

<svelte:head><title>{page.status} · Heimcloud</title></svelte:head>
<main class="wrap">
	<a href="/" aria-label="Heimcloud"><Logo /></a>
	<h1>{text}</h1>
	<p class="lead">{next}</p>
	<p><a class="btn" href="/">{de ? 'Zur Startseite' : 'Go to the home page'}</a></p>
</main>

<style>
	main { display: grid; gap: 1.5rem; padding-block: clamp(2rem, 8vw, 6rem); justify-items: start; }
	a { text-decoration: none; }
</style>
