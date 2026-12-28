<script lang="ts">
	import { JOB, KIND, STATUS, when } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const f = $derived(data.figures);
	const tone = { live: 'good', mock: 'warn', manual: '', missing: 'bad' } as const;
	const state = { live: 'Connected', mock: 'Sandbox', manual: 'By hand', missing: 'Not set up' } as const;
</script>

<svelte:head><title>Overview · Heimcloud Admin</title></svelte:head>
<h1>Overview</h1>
<dl class="figures">
	<div><dt>Open orders</dt><dd>{f.orders}</dd></div>
	<div><dt>Jobs that need you</dt><dd>{data.todo}</dd></div>
	<div><dt>Members with a service</dt><dd>{f.members}</dd></div>
	<div><dt>Servers reporting</dt><dd>{f.online} / {f.machines}</dd></div>
	<div><dt>MRR</dt><dd>{chf(f.mrr)}</dd></div>
	<div><dt>ARR</dt><dd>{chf(f.arr)}</dd></div>
</dl>
{#if data.failedMails}<p class="note bad">{data.failedMails} email(s) could not be sent in the last 7 days. Check the mail server in the Neo settings of this service.</p>{/if}

<div class="halves">
	<section class="block">
		<h2>Jobs that need you</h2>
		{#if data.jobs.length}<table><tbody>{#each data.jobs as j (j.id)}<tr><td><a href="/admin/jobs#job-{j.id}">{JOB[j.kind] ?? j.kind}</a></td><td>{j.message ?? ''}</td></tr>{/each}</tbody></table>
		{:else}<p class="empty">Nothing waits for you.</p>{/if}
	</section>
	<section class="block">
		<h2>Open orders</h2>
		{#if data.orders.length}<table><tbody>{#each data.orders as o (o.id)}<tr><td class="mono"><a href="/admin/orders/{o.id}">{o.id}</a></td><td>{KIND[o.kind]}</td><td>{STATUS[o.status]}</td><td class="num">{chf(o.total)}</td></tr>{/each}</tbody></table>
		{:else}<p class="empty">No open orders.</p>{/if}
	</section>
</div>
<div class="halves">
	<section class="block">
		<h2>Connections</h2>
		<table><tbody>{#each data.providers as p (p.name)}<tr><th scope="row">{p.name}</th><td><span class="tag {tone[p.state]}">{state[p.state]}</span></td><td class="muted">{p.note}</td></tr>{/each}</tbody></table>
	</section>
	<section class="block">
		<h2>Recent Stripe webhooks</h2>
		{#if data.hooks.length}<div class="table-scroll"><table><tbody>{#each data.hooks as h (h.stripe_event_id)}<tr><td class="num">{when(h.received_at)}</td><td class="mono">{h.type}</td><td><span class="tag {h.status === 'processed' ? 'good' : 'bad'}" title={h.error}>{h.status}</span></td></tr>{/each}</tbody></table></div>
		{:else}<p class="empty">No webhooks yet. In Stripe, send them to <code>{data.siteUrl}/api/stripe/webhook</code>.</p>{/if}
	</section>
</div>

<style>
	.figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); margin: 1.5rem 0 0; border-block: 1px solid var(--ink); }
	.figures div { padding: 0.875rem 1rem 0.875rem 0; }
	dt { font-size: 0.8125rem; color: var(--graphite); }
	dd { margin: 0.125rem 0 0; font: 500 1.25rem/1.4 var(--mono); font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
	.note { margin-top: 1rem; }
</style>
