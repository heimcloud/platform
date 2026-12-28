<script lang="ts">
	import type { Snippet } from 'svelte';
	import CadenceTag from '#lib/components/CadenceTag.svelte';
	import { CADENCES, splitLines, splitTotals, sum, withoutDrive, type Line } from '#lib/cart.ts';
	import type { Lang } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	/**
	 * `action` adds a control below a line, for example "remove" in the checkout.
	 * `brief` leaves out the note about a box without a drive, where the page shows it already.
	 */
	let { lines, lang, existingDomain, brief, action }: { lines: Line[]; lang: Lang; existingDomain?: string; brief?: boolean; action?: Snippet<[{ sku: string; name: string }]> } = $props();
	const t = $derived(dict[lang]);
	const groups = $derived(splitLines(lines));
	const totals = $derived(splitTotals(lines));
	const shown = $derived(CADENCES.filter((k) => groups[k].length));
	const due = $derived(shown.filter((k) => totals[k]));
	const domains = $derived(sum(lines.filter((l) => l.category === 'domain')));
</script>

{#each shown as k (k)}
	<section aria-label={t.cad.title[k]}>
		<h3>{t.cad.title[k]}</h3>
		<ul>
			{#each groups[k] as l (l.sku)}
				<li><span>{l.name[lang]}{#if withoutDrive([l])}<small>{t.hw.ownShort}</small>{/if}{@render action?.({ sku: l.sku, name: l.name[lang] })}</span><span class="num">{l.amount ? chf(l.amount) : t.common.free}</span></li>
			{/each}
		</ul>
		<p class="sub"><CadenceTag kind={k} {lang} /><span class="num">{chf(totals[k])} {t.cad.unit[k]}</span></p>
		{#if !brief && withoutDrive(groups[k])}<p class="note warn drive">{t.hw.ownNote}</p>{/if}
	</section>
{/each}
{#if existingDomain}
	<div class="own"><span>{t.cad.brought}: <span class="mono">{existingDomain}</span>{@render action?.({ sku: 'existing-domain', name: existingDomain })}</span><span class="num">{chf(0)}</span></div>
{/if}
<div class="due" aria-live="polite">
	<p class="total"><span>{t.common.today}</span><span class="num">{chf(sum(lines))}</span></p>
	{#if lines.length}
		<p class="why">{#each due as k, i (k)}{i ? ' + ' : ''}<span class="part">{t.cad.part[k]} <span class="num">{chf(totals[k])}</span></span>{/each}</p>
		<p class="then">
			{#if totals.month || totals.year}{t.cad.then} {#if totals.month}<strong class="num">{chf(totals.month)} {t.cad.unit.month}</strong>{/if}{#if totals.year}{' '}<span class="part">{totals.month ? '· ' : ''}<strong class="num">{chf(totals.year)} {t.cad.unit.year}</strong></span>{/if}
			{:else}{t.cad.noThen}{/if}
		</p>
		{#if domains}<p class="hint">{t.cad.domains(chf(domains))}</p>{/if}
	{/if}
</div>

<style>
	section + section { margin-top: 1.25rem; }
	h3 { font-size: 0.9375rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--line-strong); }
	li, .sub, .own, .total { display: flex; justify-content: space-between; gap: 1rem; margin: 0; max-width: none; font-size: 0.9375rem; line-height: 1.4; }
	li { padding: 0.5rem 0; border-bottom: 1px solid var(--line); }
	li small { display: block; color: var(--amber-ink); font-size: 0.8125rem; }
	.drive { margin-top: 1rem; max-width: none; font-size: 0.875rem; }
	.num { text-align: right; }
	.sub { padding-top: 0.625rem; align-items: center; font-weight: 600; }
	.own { margin-top: 1rem; padding: 0.625rem 0; border-block: 1px solid var(--line); overflow-wrap: anywhere; }
	.due { margin-top: 1.25rem; padding: 0.875rem 1rem; border: 1px solid var(--ink); border-radius: 3px; background: var(--paper); font-size: 0.8125rem; line-height: 1.5; }
	.due p { max-width: none; }
	.due p + p { margin-top: 0.375rem; }
	.due .total { align-items: baseline; font-weight: 600; font-size: 1.125rem; }
	.part { white-space: nowrap; }
	.why::first-letter { text-transform: uppercase; }
	.then { border-top: 1px solid var(--line-strong); padding-top: 0.5rem; }
	.due .then { margin-top: 0.5rem; }
	.hint { color: var(--graphite); }
</style>
