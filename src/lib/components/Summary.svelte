<script lang="ts">
	import type { Line } from '#lib/cart.ts';
	import type { Lang } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { lines, lang }: { lines: Line[]; lang: Lang } = $props();
	const t = $derived(dict[lang]);
	const total = $derived(lines.reduce((s, l) => s + l.amount, 0));
</script>

{#if lines.length}
	<ul>
		{#each lines as l (l.sku)}
			<li><span>{l.name[lang]}</span><span class="num">{l.amount ? chf(l.amount) : t.common.free}{#if l.interval}<small>{t.common[l.interval]}</small>{/if}</span></li>
		{/each}
	</ul>
{/if}
<p class="total" aria-live="polite"><span>{t.common.today}</span><span class="num">{chf(total)}</span></p>

<style>
	li, .total { display: flex; justify-content: space-between; gap: 1rem; padding: 0.55rem 0; font-size: 0.9375rem; line-height: 1.4; }
	li { border-bottom: 1px solid var(--line); }
	.num { text-align: right; }
	small { color: var(--graphite); margin-left: 0.35rem; font-size: 0.8125rem; }
	.total { margin: 0; border-top: 1px solid var(--ink); font-weight: 600; font-size: 1.125rem; padding-top: 0.9rem; max-width: none; }
	ul + .total { margin-top: -1px; }
</style>
