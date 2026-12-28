<script lang="ts">
	import type { Cadence } from '#lib/cart.ts';
	import type { Lang } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	let { kind, lang }: { kind: Cadence; lang: Lang } = $props();
</script>

<span class={['cadence', kind]}>{dict[lang].cad.tag[kind]}</span>

<style>
	.cadence { display: inline-block; padding: 0.1875rem 0.4375rem; border: 1px solid transparent; border-radius: 3px; font: 650 0.6875rem/1.2 var(--sans); letter-spacing: 0.045em; text-transform: uppercase; white-space: nowrap; }
	.once { background: #eceae4; color: #474c54; }
	.month { background: var(--slate-tint); border-color: #b4c3cd; color: var(--slate); }
	.year { background: var(--amber-tint); border-color: #e2b878; color: var(--amber-ink); }
</style>
