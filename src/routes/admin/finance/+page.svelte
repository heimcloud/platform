<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { day } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data, form } = $props();
	const r = $derived(data.report);
	const LIMIT = 10_000_000;
	const money = (n: number) => (n / 100).toFixed(2);
</script>

<svelte:head><title>Finance · Heimcloud Admin</title></svelte:head>
<div class="row between">
	<h1>Finance {data.year}</h1>
	<form class="row"><input type="hidden" name="tab" value={data.tab} /><label class="visually-hidden" for="year">Year</label><select id="year" name="year" value={data.year} onchange={(e) => e.currentTarget.form?.requestSubmit()}>{#each data.years as y (y)}<option>{y}</option>{/each}</select></form>
</div>
<nav class="tabs" aria-label="Finance"><a href="?year={data.year}" aria-current={data.tab === 'books' ? 'page' : undefined}>Books</a><a href="?year={data.year}&tab=subscriptions" aria-current={data.tab === 'subscriptions' ? 'page' : undefined}>Open Subscriptions & Renewals</a><a href="/admin/finance/report?year={data.year}">Year-end report</a><a href="/api/admin/finance/export.csv?year={data.year}" download>CSV export</a></nav>
<div aria-live="polite">{#if form?.problem}<p class="note bad">{form.problem}</p>{/if}{#if form?.ok}<p class="note good">{form.ok}</p>{/if}</div>

{#if data.tab === 'books'}
	<div class="halves">
		<section class="block"><h2>Einnahmen</h2><table><tbody>{#each r.income as x (x.category)}<tr><td>{x.label}</td><td class="num">{chf(x.amount)}</td></tr>{:else}<tr><td class="muted">No income yet.</td><td></td></tr>{/each}</tbody><tfoot><tr><th scope="row">Total</th><td class="num">{chf(r.incomeTotal)}</td></tr></tfoot></table></section>
		<section class="block"><h2>Ausgaben</h2><table><tbody>{#each r.expense as x (x.category)}<tr><td>{x.label}</td><td class="num">{chf(x.amount)}</td></tr>{:else}<tr><td class="muted">No expenses yet.</td><td></td></tr>{/each}</tbody><tfoot><tr><th scope="row">Total</th><td class="num">{chf(r.expenseTotal)}</td></tr></tfoot></table></section>
	</div>
	<p class="result"><span>Ergebnis {data.year}</span><span class="num">{chf(r.result, { sign: true })}</span></p>
	<div class="vat"><span class="small muted">Turnover of the last 12 months, VAT threshold</span><span class="num">{chf(data.rolling)} / 100’000</span><div class="meter" role="meter" aria-valuemin="0" aria-valuemax={LIMIT} aria-valuenow={Math.min(data.rolling, LIMIT)} aria-label="Turnover towards the VAT threshold"><i style="width: {Math.min(100, (data.rolling / LIMIT) * 100)}%"></i></div></div>

	<section class="block">
		<h2>Add entry</h2>
		<form method="POST" action="?/add" enctype="multipart/form-data" class="stack" {@attach enhance()}>
			<div class="fields">
				<label class="field"><span>Date</span><input type="date" name="date" required value={data.today} /></label>
				<label class="field"><span>Category</span><select name="category"><optgroup label="Einnahmen">{#each data.income as c (c.id)}<option value={c.id}>{c.label}</option>{/each}</optgroup><optgroup label="Ausgaben">{#each data.expense as c (c.id)}<option value={c.id}>{c.label}</option>{/each}</optgroup></select></label>
				<label class="field"><span>Amount in CHF</span><input class="mono" name="amount" inputmode="decimal" required placeholder="120.50" /></label>
				<label class="field"><span>Description</span><input name="description" required maxlength="300" /></label>
				<label class="field"><span>From or to</span><input name="counterparty" maxlength="120" /></label>
				<label class="field"><span>Receipt (PDF or image)</span><input type="file" name="receipt" accept="application/pdf,image/png,image/jpeg,image/webp" /></label>
			</div>
			<div><button class="btn sm">Add entry</button></div>
		</form>
	</section>

	<section class="block">
		<h2>Entries</h2>
		{#if data.entries.length}<div class="table-scroll"><table class="book">
			<thead><tr><th>Date</th><th class="num">No.</th><th>Category</th><th>Description</th><th class="num">Einnahme</th><th class="num">Ausgabe</th><th></th></tr></thead>
			<tbody>{#each data.entries as e (e.id)}<tr>
				<td class="num left">{day(e.date)}</td><td class="num">{e.id}</td><td>{data.labels[e.category] ?? e.category}</td>
				<td>{e.description}{#if e.counterparty}<br /><span class="muted">{e.counterparty}</span>{/if}</td>
				<td class="num">{e.kind === 'income' ? chf(e.amount) : ''}</td><td class="num">{e.kind === 'expense' ? chf(e.amount) : ''}</td>
				<td class="small">{#if e.estimated}<span class="muted">estimated</span> {/if}{#if e.receipt}<a href="/api/admin/receipts/{e.receipt}">Receipt</a> {/if}{#if e.source === 'manual'}<form method="POST" action="?/reverse" {@attach enhance()}><input type="hidden" name="id" value={e.id} /><button class="link muted">Reverse</button></form>{/if}</td>
			</tr>{/each}</tbody>
		</table></div>{:else}<p class="empty">No entries in {data.year}.</p>{/if}
	</section>

	<section class="block">
		<h2>Vermögenslage</h2>
		<p class="small muted">For the year-end report. The cash position is the opening amount plus the result.</p>
		<form method="POST" action="?/balance" class="stack" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
			<input type="hidden" name="year" value={data.year} />
			<div class="fields">
				<label class="field"><span>Cash on 1 January</span><input class="mono" name="opening" value={money(data.balance.opening)} /></label>
				<label class="field"><span>Owed to us, 31 December</span><input class="mono" name="receivables" value={money(data.balance.receivables)} /></label>
				<label class="field"><span>Stock and equipment</span><input class="mono" name="inventory" value={money(data.balance.inventory)} /></label>
				<label class="field"><span>We owe, 31 December</span><input class="mono" name="liabilities" value={money(data.balance.liabilities)} /></label>
			</div>
			<div><button class="btn sm">Save assets</button></div>
		</form>
	</section>
{:else}
	<p class="result"><span>MRR</span><span class="num">{chf(data.subs.mrr)}</span></p>
	<p class="result thin"><span>ARR</span><span class="num">{chf(data.subs.arr)}</span></p>
	<section class="block"><h2>Subscriptions</h2>
		{#if data.subs.rows.length}<div class="table-scroll"><table><thead><tr><th>Member</th><th>Plan</th><th>State</th><th class="num">Next date</th><th class="num">Price</th></tr></thead><tbody>{#each data.subs.rows as s (s.id)}<tr><td><a href="/admin/members/{s.member_id}">{s.email}</a></td><td class="mono">{s.plan}</td><td>{s.source === 'manual' ? 'free' : s.status}</td><td class="num">{day(s.period_end)}</td><td class="num">{chf(s.price)} / {s.interval}</td></tr>{/each}</tbody></table></div>{:else}<p class="empty">No open subscriptions.</p>{/if}
	</section>
	<section class="block"><h2>We have to renew</h2>
		{#if data.renewals.length}<table><tbody>{#each data.renewals as x, i (i)}<tr><td class="num left">{day(x.at)}</td><td>{x.what}</td><td><a href="/admin/members/{x.member_id}">{x.email}</a></td></tr>{/each}</tbody></table>{:else}<p class="empty">No AirVPN accounts or domains yet.</p>{/if}
	</section>
{/if}

<style>
	.tabs { display: flex; flex-wrap: wrap; gap: 0.5rem 1.75rem; margin: 1rem 0; border-bottom: 1px solid var(--line-strong); font-size: 0.9375rem; }
	.tabs a { text-decoration: none; padding: 0.5rem 0; } .tabs a:hover { box-shadow: inset 0 -2px var(--line-strong); } .tabs a[aria-current] { box-shadow: inset 0 -2px var(--red); }
	.result { display: flex; justify-content: space-between; max-width: none; margin-top: 1.5rem; padding: 0.75rem 0; border-block: 1px solid var(--ink); font-weight: 600; font-size: 1.125rem; } .thin { margin-top: 0; border-top: 0; }
	.vat { display: grid; grid-template-columns: 1fr auto; gap: 0.375rem 1rem; margin-top: 1.25rem; align-items: baseline; } .vat .num { font-size: 0.8125rem; color: var(--graphite); }
	.meter { grid-column: 1 / -1; height: 3px; background: var(--line); } .meter i { display: block; height: 100%; background: var(--graphite); }
	.left { text-align: left; } .book { min-width: 56rem; }
	#year { min-width: 6rem; }
</style>
