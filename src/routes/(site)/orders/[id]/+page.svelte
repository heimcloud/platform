<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import CadenceTag from '#lib/components/CadenceTag.svelte';
	import { cadenceOf, withoutDrive } from '#lib/cart.ts';
	import { dateTimeText, dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.order);
	const o = $derived(data.order);
	const pending = $derived(o.status === 'pending');
	const closed = $derived(o.status === 'refunded' || o.status === 'cancelled');
	const at = (s: string) => data.events.findLast((e: { status: string }) => e.status === s)?.at;
	const here = $derived(data.flow.indexOf(o.status));
	$effect(() => {
		if (!pending || !data.returning) return;
		const timer = setInterval(() => void refreshAll(), 3000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head><title>{t.title(o.id)} · Heimcloud</title></svelte:head>
<div class="wrap page-head">
	<h1>{data.returning && !pending ? t.thanks : t.title(o.id)}</h1>
	<p class="lead" aria-live="polite">{pending ? (data.returning ? t.pending : t.notPaid) : data.returning ? t.confirm : (t.st[o.status] ?? o.status)}</p>
</div>
<div class="wrap cols">
	<div class="stack">
		{#if !pending && !closed && here < data.flow.length - 1}
			<section>
				<h2>{t.next}</h2>
				<p>{o.kind === 'kit' ? t.nextKit : o.kind === 'mail-in' && o.status === 'awaiting_parcel' ? t.nextMail : o.kind === 'digital' ? t.nextDigital : t.st[o.status]}</p>
			</section>
		{:else if o.kind === 'digital' && o.status === 'completed'}
			<section><h2>{t.next}</h2><p>{t.nextDigital}</p></section>
		{/if}
		{#if !pending}
			<p class="row">
				{#if o.kind === 'mail-in' && o.status === 'awaiting_parcel'}<a class="btn primary" href="/orders/{o.id}/rma{data.query}">{t.rma}</a>{/if}
				<a class="btn" href={data.signedIn ? '/account' : '/account/login'}>{t.account}</a>
				{#if o.tracking}<a class="btn quiet" href="https://service.post.ch/ekp-web/ui/entry/search/{encodeURIComponent(o.tracking)}">{t.track}</a>{/if}
			</p>
			{#if o.kind !== 'digital' && !closed}
				<section>
					<h2>{t.progress}</h2>
					<ol>
						{#each data.flow as s, i (s)}
							<li class={{ done: i <= here }} aria-current={i === here ? 'step' : undefined}><span>{t.st[s]}</span>{#if i <= here && at(s)}<time class="num">{dateTimeText(at(s), lang)}</time>{/if}</li>
						{/each}
					</ol>
				</section>
			{/if}
		{/if}
	</div>
	<aside class="panel">
		<h2>{t.items}</h2>
		<p class="mono small">{o.id}</p>
		<table>
			<tbody>{#each o.lines as l (l.sku)}<tr><td>{l.name[lang]} <CadenceTag kind={cadenceOf(l)} {lang} /></td><td class="num">{l.amount ? chf(l.amount) : c.common.free}</td></tr>{/each}</tbody>
			<tfoot>
				<tr><th scope="row">{c.common.total}</th><td class="num">{chf(o.total)}</td></tr>
				{#if o.refunded}<tr><td>{t.refunded}</td><td class="num">{chf(-o.refunded)}</td></tr>{/if}
			</tfoot>
		</table>
		{#if withoutDrive(o.lines) && !closed}<p class="note warn drive">{c.hw.ownNote}</p>{/if}
	</aside>
</div>

<style>
	.cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(18rem, 5fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.stack { gap: 2rem; }
	h2 { font-size: 1.375rem; margin-bottom: 0.75rem; }
	aside h2 { margin-bottom: 0.25rem; }
	aside table { margin-top: 0.75rem; }
	.drive { margin-top: 1rem; font-size: 0.875rem; }
	ol { border-top: 1px solid var(--line-strong); }
	li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.75rem 0 0.75rem 1.75rem; border-bottom: 1px solid var(--line); position: relative; color: var(--graphite); }
	li::before { content: ''; position: absolute; left: 0.25rem; top: 1.25rem; width: 0.625rem; height: 0.625rem; border: 1.5px solid var(--line-strong); border-radius: 50%; }
	li.done { color: var(--ink); }
	li.done::before { background: var(--pine); border-color: var(--pine); }
	li[aria-current] { font-weight: 600; }
	time { font-weight: 400; color: var(--graphite); }
	@media (max-width: 60rem) { .cols { grid-template-columns: 1fr; } }
</style>
