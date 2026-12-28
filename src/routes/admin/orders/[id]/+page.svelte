<script lang="ts">
	import { enhance } from '$app/forms';
	import Copy from '#lib/components/Copy.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { KIND, NEXT, STATUS, when } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data, form } = $props();
	const o = $derived(data.order);
	const at = $derived(data.flow.indexOf(o.status));
	const next = $derived(at >= 0 ? data.flow[at + 1] : undefined);
	const command = $derived(`heimcloud-flash --order ${o.id}`);
	const token = $derived(form && 'token' in form ? form.token : undefined);
	const problem = $derived(form && 'problem' in form ? form.problem : undefined);
</script>

<svelte:head><title>{o.id} · Heimcloud Admin</title></svelte:head>
<p class="small"><a href="/admin/orders">Orders</a></p>
<div class="row between"><h1 class="mono">{o.id}</h1><span>{KIND[o.kind]}, {STATUS[o.status]}</span></div>
{#if problem}<p class="note bad" role="alert">{problem}</p>{/if}

{#if o.kind !== 'digital' && at >= 0}
	<ol class="flow">{#each data.flow as s, i (s)}<li class={{ done: i <= at }} aria-current={i === at ? 'step' : undefined}>{STATUS[s]}</li>{/each}</ol>
	<div class="row">
		{#if next === 'shipped' || o.status === 'shipped'}
			<form class="ship" method="POST" action="?/move" {@attach enhance()}>
				<input type="hidden" name="status" value="shipped" />
				<label class="field"><span>Swiss Post tracking number</span><input class="mono" name="tracking" required value={o.tracking ?? ''} placeholder="99.60.123456.12345678" /></label>
				<button class={['btn', { primary: o.status !== 'shipped' }]}>{o.status === 'shipped' ? 'Correct number, mail again' : 'Mark as shipped, tell the member'}</button>
			</form>
		{/if}
		{#if next && next !== 'shipped'}<form method="POST" action="?/move" {@attach enhance()}><input type="hidden" name="status" value={next} /><button class="btn primary">{NEXT[next] ?? STATUS[next]}</button></form>{/if}
	</div>
{/if}

<div class="halves">
	<section class="block">
		<h2>Items</h2>
		<table>
			<tbody>{#each o.lines as l (l.sku)}<tr><td>{l.name.en}</td><td class="muted">{l.interval ? `per ${l.interval}` : ''}</td><td class="num">{chf(l.amount)}</td></tr>{/each}</tbody>
			<tfoot><tr><th scope="row" colspan="2">Total</th><td class="num">{chf(o.total)}</td></tr>{#if o.refunded}<tr><td colspan="2">Refunded</td><td class="num">{chf(-o.refunded)}</td></tr>{/if}</tfoot>
		</table>
		<p class="small">{#if data.stripe}<a href={data.stripe}>Open the payment in Stripe</a>. To refund, use Stripe: the books follow by themselves.{:else}<span class="muted">No Stripe payment is linked.</span>{/if}</p>
	</section>
	<section class="block">
		<h2>Member</h2>
		<p><a href="/admin/members/{data.member.id}">{data.member.name || data.member.email}</a><br />{data.member.email}{#if data.phone}<br />{data.phone}{/if}</p>
		{#if data.shipTo.length}<h2>Ship to</h2><address>{#each data.shipTo as l, i (i)}{l}<br />{/each}</address>{/if}
		{#if o.device}<h2>Device sent in</h2><p>{o.device}</p>{/if}
	</section>
</div>

{#if o.kind !== 'digital'}
	<div class="halves">
		<section class="block">
			<h2>Flash Neo</h2>
			<p class="small muted">Run this on your workstation, with the box started from the Neo installer. The script asks for the pairing token.</p>
			<div class="copy"><code>{command}</code><Copy text={command} label="Copy" done="Copied" /></div>
			{#if token}<div class="copy"><code>{token}</code><Copy text={token} label="Copy" done="Copied" /></div><p class="small muted">Valid for 24 hours, works once, shown only now.</p>
			{:else}<form method="POST" action="?/pair" {@attach enhance()}><button class="btn sm">Create pairing token</button></form>{/if}
			<p class="row">
				{#if o.kind === 'mail-in'}<a class="btn sm quiet" href={data.slip}><Icon name="print" size={16} />Packing slip</a>{/if}
				<a class="btn sm quiet" href="/admin/orders/{o.id}/welcome"><Icon name="print" size={16} />Welcome sheet</a>
			</p>
		</section>
		<section class="block">
			<h2>Workbench time</h2>
			{#if data.bookings.length}<table><tbody>{#each data.bookings as b (b.uid)}<tr><td>{b.title}</td><td class="num">{when(b.starts_at)}</td></tr>{/each}</tbody></table>{:else}<p class="muted">{o.kind === 'mail-in' ? 'Booked when the parcel arrives.' : 'Not booked yet.'}</p>{/if}
		</section>
	</div>
{/if}
<section class="block"><h2>History</h2><table><tbody>{#each data.events as e, i (i)}<tr><td class="num left">{when(e.created_at)}</td><td>{STATUS[e.status] ?? e.status}</td><td class="muted">{e.note}</td></tr>{/each}</tbody></table></section>

<style>
	h1.mono { font-size: 1.75rem; }
	.flow { display: flex; flex-wrap: wrap; gap: 0.25rem 2rem; margin: 1.5rem 0; border-top: 1px solid var(--ink); }
	.flow li { color: var(--graphite); font-size: 0.875rem; padding-top: 0.6rem; position: relative; }
	.flow li::before { content: ''; position: absolute; top: -4px; left: 0; width: 7px; height: 7px; background: var(--line-strong); }
	.flow .done { color: var(--ink); } .flow .done::before { background: var(--pine); }
	.flow [aria-current] { font-weight: 600; }
	.ship { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end; } .ship input { min-width: 18rem; }
	address { font-style: normal; }
	.copy { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--surface); padding: 0.375rem 0.375rem 0.375rem 0.75rem; }
	.copy code { overflow-wrap: anywhere; }
	.left { text-align: left; }
</style>
