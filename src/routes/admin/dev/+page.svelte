<script lang="ts">
	import { when } from '#lib/adminText.ts';
	let { data } = $props();
	let busy = $state(false);
</script>

<svelte:head><title>Sandbox · Heimcloud Admin</title></svelte:head>
<h1>Sandbox</h1>
<section class="block first">
	<p>Creates a member with a paid box, every club service, a domain, a mailbox and two simulated Neo servers. It runs through the same webhook code as a real payment. Nothing is bought.</p>
	<form method="POST" action="?/bundle" onsubmit={() => setTimeout(() => (busy = true))}><button class="btn primary" disabled={busy}>{busy ? 'Creating …' : 'Create Test Member + Full Club Bundle'}</button></form>
</section>
<section class="block">
	<h2>Dev Inbox</h2>
	{#each data.inbox as m (m.id)}
		<details><summary><span class="num">{when(m.created_at)}</span><strong>{m.subject}</strong><span class="muted">{m.recipient}</span></summary><p class="body">{m.body}</p>{#if m.link}<p><a href={m.link}>{m.link}</a></p>{/if}</details>
	{:else}<p class="empty">No emails yet.</p>{/each}
</section>
<section class="block">
	<h2>Mock Upstream Log</h2>
	{#each data.log as l (l.id)}
		<details><summary><span class="num">{when(l.created_at)}</span><strong>{l.provider}</strong><span class="mono">{l.action}</span></summary><div class="pair"><div><h3>Would have sent</h3><pre>{l.request}</pre></div><div><h3>Simulated answer</h3><pre>{l.response}</pre></div></div></details>
	{:else}<p class="empty">No provider was asked for anything yet.</p>{/each}
</section>

<style>
	.first { margin-top: 1.25rem; }
	details { border-top: 1px solid var(--line); padding: 0.6rem 0; }
	summary { flex-wrap: wrap; font-weight: 400; font-size: 0.9375rem; gap: 0.25rem 1rem; }
	.block { gap: 0; } .block h2 { margin-bottom: 0.75rem; } .first { gap: 1rem; }
	.body { white-space: pre-line; margin: 0.75rem 0; }
	.pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: 1rem; margin-top: 0.75rem; } h3 { font-size: 0.875rem; margin-bottom: 0.4rem; }
</style>
