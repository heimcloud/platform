<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
	let { data, children } = $props();
	const links = $derived([
		['/admin', 'Overview'], ['/admin/orders', 'Orders'], ['/admin/members', 'Members'], ['/admin/jobs', 'Jobs'], ['/admin/finance', 'Finance'], ['/admin/calendar', 'Calendar'],
		...(data.mode === 'dev' ? [['/admin/dev', 'Sandbox']] : [])
	]);
	const on = (href: string) => (href === '/admin' ? page.url.pathname === href : page.url.pathname.startsWith(href));
</script>

<svelte:head><meta name="robots" content="noindex, nofollow" /></svelte:head>
<header class="no-print">
	<div class="wrap">
		<a class="home" href="/admin"><Logo /><em>Admin</em></a>
		<nav aria-label="Admin">{#each links as [href, label] (href)}<a {href} aria-current={on(href) ? 'page' : undefined}>{label}{#if href === '/admin/jobs' && data.todo}<span class="n">{data.todo}</span>{/if}</a>{/each}</nav>
		<a class="site" href="/">Website</a>
	</div>
</header>
<main class="wrap admin" lang="en">{@render children()}</main>

<style>
	header { background: var(--surface); border-bottom: 1px solid var(--line-strong); }
	header .wrap { display: flex; align-items: center; gap: 0.5rem 2rem; min-height: 3.75rem; padding-block: 0.625rem; flex-wrap: wrap; }
	.home { display: flex; gap: 0.5rem; align-items: center; text-decoration: none; }
	.home em { font-style: normal; color: var(--graphite); }
	nav { display: flex; gap: 0.25rem 1.375rem; overflow-x: auto; scrollbar-width: none; }
	nav a, .site { font-size: 0.9375rem; text-decoration: none; padding: 0.5rem 0; white-space: nowrap; }
	nav a:hover, .site:hover { text-decoration: underline; text-decoration-color: var(--red); }
	nav a[aria-current] { box-shadow: inset 0 -2px var(--red); }
	.site { margin-left: auto; color: var(--graphite); }
	.n { font: 600 0.75rem/1 var(--mono); background: var(--amber); color: #fff; border-radius: 2px; padding: 0.15rem 0.35rem; margin-left: 0.4rem; }
	.admin { padding-block: 2.25rem 5rem; }
	.admin :global(h1) { font-size: 1.875rem; letter-spacing: -0.03em; }
	.admin :global(h2) { font-size: 1.1875rem; letter-spacing: -0.02em; }
	.admin :global(td.num:first-child) { text-align: left; }
	.admin :global(table) { font-size: 0.875rem; }
	.admin :global(:is(th, td)) { padding-block: 0.55rem; }
	.admin :global(.block) { margin-top: 2.5rem; display: grid; gap: 0.875rem; min-width: 0; align-content: start; }
	.admin :global(.halves) { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr)); gap: 0 3rem; }
	.admin :global(.fields) { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: 0.875rem; align-items: start; }
	.admin :global(:is(input:not([type='checkbox'], [type='radio'], [type='file']), select)) { min-height: 2.375rem; font-size: 0.9375rem; padding-block: 0.3rem; }
	.admin :global(textarea) { font: 0.875rem/1.5 var(--mono); min-height: 6rem; }
	@media print { .admin { padding: 0; } }
</style>
