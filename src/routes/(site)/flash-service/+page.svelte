<script lang="ts">
	import Credit from '#lib/components/Credit.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import { FLASH_PRICE, RESTORE_PRICE } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { breadcrumbsSchema, flashServiceSchema } from '#lib/seo.ts';
	let { data } = $props();
	const c = $derived(dict[data.lang]);
	const t = $derived(c.flash);
	const ok = $state<Record<string, boolean>>({ cpu: false, ram: false, net: false, ssd: false, bios: false });
	let restore = $state<boolean>(data.restore ?? false);
	const left = $derived(Object.values(ok).filter((v) => !v).length);
	const total = $derived(FLASH_PRICE + (restore ? RESTORE_PRICE : 0));
</script>

<Seo
	title="{t.title} · Heimcloud"
	description={t.lead}
	siteUrl={data.siteUrl}
	lang={data.lang}
	mode={data.mode}
	schema={[flashServiceSchema(data.siteUrl, data.lang), breadcrumbsSchema(data.siteUrl, [{ name: 'Heimcloud', path: '/' }, { name: c.nav.flash, path: '/flash-service' }])]}
/>
<div class="wrap page-head"><h1>{t.title}</h1><p class="lead">{t.lead}</p></div>

<div class="wrap figures">
	<Shot shot="minipc" lang={data.lang} eager>{t.photo} <Credit photo="minipc" lang={data.lang} /></Shot>
	<Shot shot="versioning" lang={data.lang} eager>{t.neo}</Shot>
</div>

<form method="POST" class="wrap cols">
	<div>
		<h2>{t.checkTitle}</h2>
		<div class="choices">
			{#each t.checks as q (q.k)}
				<label class="choice"><input type="checkbox" required bind:checked={ok[q.k]} /><span><strong>{q.q}</strong><p>{q.h}</p></span><span class={['mark', { yes: ok[q.k] }]}>{#if ok[q.k]}<Icon name="check" size={20} />{/if}</span></label>
			{/each}
		</div>
		<p class="verdict" aria-live="polite"><span class="tag {left ? '' : 'good'}">{left ? t.notYet(left) : t.ok}</span></p>
		<p class="small muted">{t.unsure} <a href="mailto:{data.contact}">{data.contact}</a></p>
	</div>
	<aside class="panel">
		<p class="price"><span>{t.price}</span><span class="num">{chf(total)}</span></p>
		<ul>{#each t.includes as x (x)}<li><Icon name="check" />{x}</li>{/each}</ul>
		<p class="small muted">{t.notIncluded}</p>
		<label class="field"><span>{t.device}</span><input name="device" required maxlength="120" value={data.device} placeholder={t.deviceHint} /></label>
		<label class="restore-box">
			<input type="checkbox" name="restore" value="1" bind:checked={restore} />
			<span><strong>{t.restoreLabel}</strong> <span class="num">+ {chf(RESTORE_PRICE)}</span><small>{t.restoreHint}</small></span>
		</label>
		<label class="check small"><input type="checkbox" required /><span>{t.erase}</span></label>
		<button class="btn primary" disabled={left > 0}>{t.order}</button>
	</aside>
</form>

<section class="section wrap">
	<h2>{t.stepsTitle}</h2>
	<ol class="steps">
		{#each t.steps as s, i (s.t)}<li><span class="n num" aria-hidden="true">{i + 1}</span><h3>{s.t}</h3><p class="muted">{s.d}</p></li>{/each}
	</ol>
</section>

<style>
	.cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(18rem, 5fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; padding-bottom: clamp(3rem, 6vw, 5rem); }
	h2 { margin-bottom: 1.25rem; }
	.mark { width: 1.25rem; color: var(--pine); }
	.verdict { margin: 1.25rem 0 0.5rem; min-height: 1.5rem; }
	.verdict .tag { font-size: 0.9375rem; }
	aside { display: grid; gap: 1.125rem; }
	aside li { display: flex; gap: 0.625rem; padding: 0.55rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; line-height: 1.45; }
	aside li :global(svg) { color: var(--pine); flex: none; margin-top: 0.15rem; }
	.price { display: flex; justify-content: space-between; align-items: baseline; font-weight: 600; }
	.price .num { font-size: 1.75rem; letter-spacing: -0.03em; }
	.restore-box { display: flex; gap: 0.75rem; align-items: flex-start; padding: 0.75rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--paper); cursor: pointer; font-size: 0.875rem; line-height: 1.45; }
	.restore-box:has(input:checked) { background: var(--surface); border-color: var(--ink); }
	.restore-box input { margin-top: 0.2rem; }
	.restore-box small { display: block; margin-top: 0.25rem; color: var(--graphite); font-size: 0.8125rem; }
	.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem 0; margin-top: 2.25rem; }
	.steps li { border-top: 1px solid var(--ink); padding: 1.125rem 1.75rem 0 0; display: grid; gap: 0.5rem; align-content: start; position: relative; }
	.steps li::before { content: ''; position: absolute; top: -4px; left: 0; width: 7px; height: 7px; background: var(--red); }
	.n { color: var(--graphite); }
	@media (max-width: 60rem) { .cols { grid-template-columns: 1fr; } .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2rem 0; } }
	@media (max-width: 45rem) { .steps { grid-template-columns: 1fr; gap: 2rem; } }
</style>
