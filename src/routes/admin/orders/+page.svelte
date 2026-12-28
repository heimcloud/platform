<script lang="ts">
	import { KIND, STATUS, when } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const ORDER = ['paid', 'parts_ordered', 'assembling', 'awaiting_parcel', 'received', 'flashing', 'shipped', 'completed', 'refunded', 'cancelled', 'pending'];
	const groups = $derived(ORDER.map((s) => ({ s, list: data.orders.filter((o) => o.status === s) })).filter((g) => g.list.length));
</script>

<svelte:head><title>Orders · Heimcloud Admin</title></svelte:head>
<div class="row between"><h1>Orders</h1><a href={data.everything ? '/admin/orders' : '/admin/orders?all'}>{data.everything ? 'Show open orders' : 'Show all orders'}</a></div>
{#each groups as g (g.s)}
	<section class="block">
		<h2>{STATUS[g.s]} <span class="muted">({g.list.length})</span></h2>
		<div class="table-scroll"><table>
			<thead><tr><th>Order</th><th>Kind</th><th>Member</th><th>Paid</th><th class="num">Total</th></tr></thead>
			<tbody>{#each g.list as o (o.id)}<tr><td class="mono"><a href="/admin/orders/{o.id}">{o.id}</a></td><td>{KIND[o.kind]}</td><td>{o.name || o.email}</td><td class="num left">{when(o.at)}</td><td class="num">{chf(o.total)}</td></tr>{/each}</tbody>
		</table></div>
	</section>
{:else}<p class="empty block">No open orders.</p>{/each}

<style>
	table { table-layout: fixed; min-width: 42rem; }
	.left { text-align: left; }
</style>
