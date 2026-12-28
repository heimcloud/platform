<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { day } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const r = $derived(data.r);
</script>

{#snippet line(label: string, n: number)}<tr><td>{label}</td><td class="num">{chf(n)}</td></tr>{/snippet}

<svelte:head><title>Jahresrechnung {r.year} {data.verein.name}</title></svelte:head>
<div class="no-print row between"><a href="/admin/finance?year={r.year}">Back to finance</a><button class="btn primary" onclick={() => window.print()}><Icon name="print" />Print</button></div>
<article lang="de-CH">
	<header><p><strong>{data.verein.name}</strong>{#if data.verein.address}<br />{data.verein.address.replace(/\n/g, ', ')}{/if}</p></header>
	{#if data.mode === 'dev'}<p class="note warn">Sandbox-Zahlen. Keine echte Jahresrechnung.</p>{/if}
	<h1>Jahresrechnung {r.year}</h1>
	<p class="muted small">Einnahmen- und Ausgabenrechnung sowie Vermögenslage nach Art. 957 Abs. 2 OR, 1. Januar bis 31. Dezember {r.year}, in Schweizer Franken.</p>
	<section><h2>Einnahmen</h2><table><tbody>{#each r.income as x (x.category)}{@render line(x.label, x.amount)}{/each}</tbody><tfoot><tr><th scope="row">Total Einnahmen</th><td class="num">{chf(r.incomeTotal)}</td></tr></tfoot></table></section>
	<section><h2>Ausgaben</h2><table><tbody>{#each r.expense as x (x.category)}{@render line(x.label, x.amount)}{/each}</tbody><tfoot><tr><th scope="row">Total Ausgaben</th><td class="num">{chf(r.expenseTotal)}</td></tr></tfoot></table></section>
	<p class="sum"><span>{r.result < 0 ? 'Verlust' : 'Gewinn'} {r.year}</span><span class="num">{chf(r.result)}</span></p>
	<section><h2>Vermögenslage per 31. Dezember {r.year}</h2><table>
		<tbody>{@render line('Flüssige Mittel am 1. Januar', r.opening)}{@render line('Ergebnis des Jahres', r.result)}{@render line('Flüssige Mittel am 31. Dezember', r.closing)}{@render line('Guthaben und Forderungen', r.receivables)}{@render line('Lager und Einrichtungen', r.inventory)}{@render line('Schulden', -r.liabilities)}</tbody>
		<tfoot><tr><th scope="row">Reinvermögen</th><td class="num">{chf(r.netAssets)}</td></tr></tfoot></table></section>
	{#if r.estimated}<p class="small muted">{r.estimated} Buchungen beruhen auf Schätzungen (Gebühren oder Einkaufspreise) und sind im CSV-Export markiert.</p>{/if}
	<footer><div><span>Ort, Datum</span></div><div><span>Kasse</span></div><div><span>Revision</span></div></footer>
	<p class="small muted">Erstellt am {day(data.today)}.</p>
</article>

<style>
	article { max-width: 50rem; margin: 1.5rem auto 0; background: #fff; border: 1px solid var(--line); padding: clamp(1.25rem, 5vw, 3.5rem); display: grid; gap: 1.75rem; }
	h2 { margin-bottom: 0.4rem; }
	.sum { display: flex; justify-content: space-between; max-width: none; border-block: 1px solid var(--ink); padding: 0.75rem 0; font-weight: 600; }
	footer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; margin-top: 3rem; } footer div { border-top: 1px solid var(--ink); padding-top: 0.4rem; font-size: 0.8125rem; }
	section { break-inside: avoid; }
	@media print { article { border: 0; padding: 0; margin: 0; max-width: none; } }
</style>
