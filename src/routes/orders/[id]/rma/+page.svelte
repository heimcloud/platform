<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { dateText, dict } from '#lib/i18n.ts';
	let { data } = $props();
	const c = $derived(dict[data.lang]);
	const t = $derived(c.order.slip);
</script>

<svelte:head><title>{t.title} {data.id}</title></svelte:head>
<main class="sheet">
	<div class="no-print row between tools"><a href={data.back}>{t.back}</a><button class="btn primary" onclick={() => window.print()}><Icon name="print" />{c.common.print}</button></div>
	<header><Logo /><span>{t.title}</span></header>
	{#if data.mode === 'dev'}<p class="note warn"><strong>{t.sandbox}</strong></p>{/if}
	<section class="code"><span>{t.code}</span><strong class="mono">{data.id}</strong><time>{dateText(data.created, data.lang)}</time></section>
	<section class="two">
		<div><h2>{t.to}</h2>{#if data.to.length}<address class="big">{#each data.to as l, i (i)}{l}<br />{/each}</address>{:else}<p class="note bad">{t.noAddress}</p>{/if}</div>
		<div><h2>{t.from}</h2><address>{#each data.from as l, i (i)}{l}<br />{/each}</address>{#if data.device}<h2 class="dev">{t.device}</h2><p>{data.device}</p>{/if}</div>
	</section>
	<section><h2>{t.list}</h2><ul>{#each t.items as i (i)}<li><i></i>{i}</li>{/each}</ul></section>
	<section class="ours"><h2>{t.ours}</h2><ul class="lines">{#each t.oursItems as i (i)}<li><span>{i}</span><b></b></li>{/each}</ul></section>
</main>

<style>
	.sheet { width: 100%; max-width: 50rem; margin: 2rem auto; padding: clamp(1.25rem, 5vw, 3.5rem); background: #fff; border: 1px solid var(--line); display: grid; gap: 2rem; }
	header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 1rem; border-bottom: 1px solid var(--ink); font-weight: 550; }
	.code { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 0.25rem 1rem; }
	.code span { grid-column: 1 / -1; font-size: 0.875rem; color: var(--graphite); }
	.code strong { font-size: clamp(2rem, 9vw, 3.75rem); font-weight: 600; letter-spacing: -0.03em; line-height: 1; }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; padding-block: 1.5rem; border-block: 1px solid var(--line); }
	h2 { font-size: 0.9375rem; letter-spacing: 0; margin-bottom: 0.6rem; }
	.dev { margin-top: 1.25rem; }
	address { font-style: normal; }
	.big { font-size: 1.25rem; font-weight: 550; line-height: 1.45; }
	li { display: flex; gap: 0.75rem; align-items: center; padding: 0.4rem 0; }
	i { width: 1rem; height: 1rem; border: 1.5px solid var(--ink); flex: none; }
	.lines li { align-items: end; padding: 0.7rem 0; } .lines span { flex: none; } b { flex: 1; border-bottom: 1px solid var(--graphite); }
	.ours { border-top: 1px dashed var(--graphite); padding-top: 1.5rem; }
	@media (max-width: 40rem) { .two { grid-template-columns: 1fr; } .sheet { margin: 0; border: 0; } }
	@media print { .sheet { margin: 0; padding: 0; border: 0; max-width: none; } }
</style>
