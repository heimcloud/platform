<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { dict } from '#lib/i18n.ts';
	import { orgSchema, safeJsonLd } from '#lib/seo.ts';
	let { data, children } = $props();
	const t = $derived(dict[data.lang]);
	const org = $derived(safeJsonLd(orgSchema(data.siteUrl, data.contact)));
	const links = $derived([
		['/hardware', t.nav.hardware], ['/flash-service', t.nav.flash], ['/club', t.nav.club], ['/apps', t.nav.apps], ['/#verein', t.nav.verein]
	]);
	let open = $state(false);
	$effect(() => {
		page.url.pathname;
		open = false;
	});
	const current = (href: string) => (page.url.pathname === href ? 'page' : undefined);
</script>

{#snippet language()}
	<form method="POST" action="/lang">
		<input type="hidden" name="lang" value={data.lang === 'de' ? 'en' : 'de'} />
		<input type="hidden" name="to" value={page.url.pathname + page.url.search} />
		<button class="plain" lang={data.lang === 'de' ? 'en' : 'de'}>{t.nav.other}</button>
	</form>
{/snippet}

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<script type="application/ld+json">${org}</script>`}
</svelte:head>
<a class="skip" href="#main">{t.common.skip}</a>
<header class="no-print">
	<div class="wrap bar">
		<a class="home" href="/" aria-label="Heimcloud"><Logo /></a>
		<nav class="wide" aria-label={t.nav.menu}>
			{#each links as [href, label] (href)}<a {href} aria-current={current(href)}>{label}</a>{/each}
		</nav>
		<div class="tools">
			<span class="wide-only">{@render language()}</span>
			<a class="wide-only" href="/account" aria-current={current('/account')}>{t.nav.account}</a>
			{#if data.cartCount}
				<a class="cart" href="/checkout"><Icon name="bag" /><span class="cart-label">{t.nav.cart}</span> <span class="num">{data.cartCount}</span></a>
			{/if}
			<button class="plain burger" aria-expanded={open} aria-controls="menu" onclick={() => (open = !open)}><Icon name={open ? 'close' : 'menu'} size={22} /><span class="visually-hidden">{t.nav.menu}</span></button>
		</div>
	</div>
	{#if open}
		<nav id="menu" class="wrap narrow" aria-label={t.nav.menu}>
			{#each links as [href, label] (href)}<a {href} onclick={() => (open = false)} aria-current={current(href)}>{label}</a>{/each}
			<a href="/account">{t.nav.account}</a>
			{@render language()}
		</nav>
	{/if}
</header>

<main id="main">{@render children()}</main>

<footer class="no-print">
	<div class="wrap foot">
		<div><Logo /><p class="small muted">{t.footer.line}</p></div>
		<nav aria-label="Footer">
			<a href="/apps">{t.nav.apps}</a>
			<a href="/#verein">{t.footer.why}</a>
			<a href="/credits">{t.nav.credits}</a>
			<a href="/legal">{t.footer.legal}</a>
			<a href="https://github.com/madebydamo/neo">{t.home.neoLink}</a>
			<a href="https://github.com/heimcloud/platform">{t.footer.source}</a>
			<a href="mailto:{data.contact}">{data.contact}</a>
		</nav>
		<p class="small muted">{t.footer.built}</p>
	</div>
</footer>

<style>
	.skip { position: absolute; left: -999rem; background: var(--ink); color: var(--paper); padding: 0.75rem 1rem; z-index: 10; }
	.skip:focus { left: 0; top: 0; }
	header { border-bottom: 1px solid var(--line); background: var(--paper); }
	.bar { display: flex; align-items: center; gap: 1.5rem; min-height: 4.25rem; }
	.home { display: flex; text-decoration: none; }
	nav.wide { display: flex; gap: 1.75rem; margin-left: 1.5rem; }
	header a, .plain { font-size: 0.9375rem; text-decoration: none; }
	header nav a:hover, .tools a:hover, .plain:hover { text-decoration: underline; text-decoration-color: var(--red); }
	header nav a[aria-current], .tools a[aria-current] { text-decoration: underline; text-decoration-color: var(--red); text-decoration-thickness: 2px; text-underline-offset: 0.45em; }
	.tools { margin-left: auto; display: flex; align-items: center; gap: 1.25rem; }
	.plain { background: none; border: 0; padding: 0; font: inherit; font-size: 0.9375rem; color: inherit; cursor: pointer; }
	.cart { display: inline-flex; align-items: center; gap: 0.4rem; border: 1px solid var(--line-strong); border-radius: 3px; padding: 0.35rem 0.7rem; }
	.burger { display: none; min-width: 2.75rem; min-height: 2.75rem; place-items: center; margin-right: -0.6rem; }
	nav.narrow { display: grid; padding-bottom: 1rem; }
	nav.narrow a, nav.narrow :global(.plain) { padding: 0.8rem 0; border-top: 1px solid var(--line); width: 100%; text-align: left; }
	main { flex: 1; }
	footer { border-top: 1px solid var(--line-strong); }
	.foot { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 2rem; padding-block: 2.75rem; }
	.foot p { margin-top: 0.75rem; max-width: 34ch; }
	.foot > p { margin-top: 0; }
	.foot nav { display: grid; gap: 0.4rem; font-size: 0.9375rem; justify-items: start; }
	@media (max-width: 60rem) {
		nav.wide, .wide-only { display: none; }
		.burger { display: inline-grid; }
	}
	@media (max-width: 45rem) { .foot { grid-template-columns: 1fr; } .cart-label { display: none; } }
</style>
