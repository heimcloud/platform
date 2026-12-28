<script lang="ts">
	import BoxSketch from '#lib/components/BoxSketch.svelte';
	import Credit from '#lib/components/Credit.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { priceCart, emptyCart } from '#lib/cart.ts';
	import { HARDWARE, MOUNTS, PLANS, SERVICE_ORDER, STORAGE, plan, type HardwareId, type MountId, type PlanId, type ServiceId, type StorageId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.hw);
	const init = () => data.cart.hardware ?? { base: 'zimaboard' as HardwareId, storage: 'nvme1' as StorageId, mount: 'desk' as MountId };
	let base = $state<HardwareId>(init().base);
	let storage = $state<StorageId>(init().storage);
	let mount = $state<MountId>(init().mount);
	const picks = $state<Record<ServiceId, string>>(Object.fromEntries(SERVICE_ORDER.map((s) => [s, data.cart.plans.find((p: PlanId) => plan(p).service === s) ?? ''])) as Record<ServiceId, string>);
	const drives = $derived(HARDWARE[base].storage as readonly StorageId[]);
	$effect(() => {
		if (!drives.includes(storage)) storage = 'nvme1';
	});
	const plansFor = (s: ServiceId) => (Object.keys(PLANS) as PlanId[]).filter((p) => plan(p).service === s);
	const cart = $derived({ ...emptyCart(), hardware: { base, storage: drives.includes(storage) ? storage : ('nvme1' as StorageId), mount }, plans: Object.values(picks).filter(Boolean) as PlanId[] });
</script>

<svelte:head><title>{t.title} · Heimcloud</title><meta name="description" content={t.lead} /></svelte:head>
<div class="wrap page-head"><h1>{t.title}</h1><p class="lead">{t.lead}</p></div>

<div class="wrap figures">
	<Shot shot="minipc" {lang} eager>{t.photo} <Credit photo="minipc" {lang} /></Shot>
	<Shot shot="services" {lang} eager>{t.neo}</Shot>
</div>

<form method="POST" class="wrap config">
	<div class="steps">
		<fieldset>
			<legend>{t.base}</legend>
			<div class="choices">
				{#each Object.entries(HARDWARE) as [id, h] (id)}
					<label class="choice box"><input type="radio" name="base" value={id} bind:group={base} /><span class="thumb">{#if id === 'minipc'}<img src="/images/photos/minipc.jpg" alt="" width="1920" height="1266" />{:else}<BoxSketch board={id as 'zimaboard' | 'zimablade'} />{/if}</span><span><strong>{h.name[lang]}</strong><p>{h.fit[lang]}</p><span class="specs mono">{h.specs.join(' · ')}</span></span><span class="num">{chf(h.price)}</span></label>
				{/each}
			</div>
			<p class="small muted gap">{t.sketch}</p>
		</fieldset>
		<fieldset>
			<legend>{t.storage}</legend>
			<div class="choices two">
				{#each drives as id (id)}
					<label class="choice"><input type="radio" name="storage" value={id} bind:group={storage} /><span><strong>{STORAGE[id].name[lang]}</strong><p>{STORAGE[id].means[lang]}</p></span><span class="num">{STORAGE[id].price ? `+ ${chf(STORAGE[id].price)}` : c.common.free}</span></label>
				{/each}
			</div>
			{#if base !== 'minipc'}<p class="small muted gap">{t.adapter}</p>{/if}
		</fieldset>
		<fieldset>
			<legend>{t.mount}</legend>
			<div class="choices">
				{#each Object.entries(MOUNTS) as [id, m] (id)}
					<label class="choice"><input type="radio" name="mount" value={id} bind:group={mount} /><strong>{m.name[lang]}</strong><span class="num">{m.price ? `+ ${chf(m.price)}` : c.common.free}</span></label>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend>{t.services}</legend>
			<p class="small muted">{t.servicesHint}</p>
			<ul class="extras">
				{#each SERVICE_ORDER as s (s)}
					{const ps = $derived(plansFor(s))}
					<li>
						<label class="check"><input type="checkbox" checked={!!picks[s]} onchange={(e) => (picks[s] = e.currentTarget.checked ? ps[0] : '')} /><span><strong>{c.club.s[s].t}</strong></span></label>
						{#if ps.length > 1}
							<select name="plan_{s}" bind:value={picks[s]} aria-label={c.club.s[s].t}>
								<option value="">{t.noService}</option>
								{#each ps as p (p)}<option value={p}>{c.club.planLabel[p]}, {chf(plan(p).price)} {c.common[plan(p).interval]}</option>{/each}
							</select>
						{:else}
							<input type="hidden" name="plan_{s}" value={picks[s]} /><span class="num">{chf(plan(ps[0]).price)} {c.common[plan(ps[0]).interval]}</span>
						{/if}
					</li>
				{/each}
			</ul>
			<p class="small gap"><a href="/club">{c.acc.book}</a></p>
		</fieldset>
	</div>
	<aside class="panel">
		<h2>{t.yourBox}</h2>
		<Summary lines={priceCart(cart).lines} {lang} />
		<button class="btn primary">{c.common.continue}</button>
		<p class="small muted">{t.note}</p>
	</aside>
</form>

<style>
	.box { grid-template-columns: auto 9rem 1fr auto; column-gap: 1.25rem; }
	.thumb { display: grid; grid-template: 100% / 100%; height: 7rem; padding: 0.625rem; background: var(--surface); border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
	.thumb img { width: auto; max-width: 100%; height: 100%; margin: auto; object-fit: contain; mask: linear-gradient(to left, transparent, #000 5%); }
	.config { display: grid; grid-template-columns: minmax(0, 8fr) minmax(18rem, 4fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.steps { display: grid; gap: 3rem; }
	legend { font-size: 1.375rem; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 1rem; }
	.specs { display: block; margin-top: 0.5rem; font-size: 0.8125rem; color: var(--ink); line-height: 1.6; }
	.two { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2rem; }
	.gap { margin-top: 1rem; }
	.extras { margin-top: 1rem; border-top: 1px solid var(--line-strong); }
	.extras li { display: grid; grid-template-columns: 1fr 17rem; gap: 1rem; align-items: center; min-height: 3.75rem; padding: 0.5rem 0; border-bottom: 1px solid var(--line); }
	.extras .num { text-align: right; }
	aside { position: sticky; top: 1.5rem; display: grid; gap: 1rem; }
	aside h2 { font-size: 1.25rem; }
	@media (max-width: 60rem) { .config { grid-template-columns: 1fr; } aside { position: static; } }
	@media (max-width: 45rem) { .box { grid-template-columns: auto 1fr auto; } .thumb { grid-area: 2 / 2 / auto / -1; height: 8.5rem; margin-top: 0.5rem; } .two { grid-template-columns: 1fr; } .extras li { grid-template-columns: 1fr; gap: 0.5rem; padding: 0.9rem 0; } .extras .num { text-align: left; } }
</style>
