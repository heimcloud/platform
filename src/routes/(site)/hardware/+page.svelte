<script lang="ts">
	import Credit from '#lib/components/Credit.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { priceCart, emptyCart } from '#lib/cart.ts';
	import { HARDWARE, MOUNTS, PLANS, SERVICE_ORDER, STORAGE, plan, type HardwareId, type MountId, type PlanId, type ServiceId, type StorageId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { SHOTS } from '#lib/shots.ts';
	let { data } = $props();
	const BOXES = Object.keys(HARDWARE) as HardwareId[];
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

<form method="POST" class="wrap">
	<div class="pick">
		<!-- All three photos are there from the start, so a click changes the picture at once. -->
		<figure>
			<div class="stage">{#each BOXES as id (id)}<img class={[id, { on: id === base }]} src={SHOTS[id].src} alt={SHOTS[id].alt[lang]} width={SHOTS[id].w} height={SHOTS[id].h} fetchpriority={id === base ? 'high' : 'auto'} />{/each}</div>
			<figcaption>{t.photo[base]} <Credit photo={base} {lang} /></figcaption>
		</figure>
		<fieldset>
			<legend>{t.base}</legend>
			<div class="choices">
				{#each BOXES as id (id)}
					{const h = $derived(HARDWARE[id])}
					<label class="choice box"><input type="radio" name="base" value={id} bind:group={base} /><span class="thumb"><img class={id} src={SHOTS[id].src} alt="" width={SHOTS[id].w} height={SHOTS[id].h} /></span><span><strong>{h.name[lang]}</strong><p>{h.fit[lang]}</p><span class="specs mono">{h.specs.join(' · ')}</span></span><span class="num">{chf(h.price)}</span></label>
				{/each}
			</div>
		</fieldset>
	</div>
	<div class="config">
		<div class="steps">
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
	</div>
</form>

<section class="wrap ready" aria-labelledby="ready">
	<div><h2 id="ready">{t.neoTitle}</h2><p class="lead">{t.neo}</p></div>
	<Shot shot="services" {lang} />
</section>

<style>
	.pick { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 6fr); gap: clamp(2rem, 4vw, 3.5rem); align-items: start; padding-bottom: clamp(2.5rem, 5vw, 4rem); }
	figure { margin: 0; display: grid; gap: 0.875rem; }
	figcaption { font-size: 0.875rem; line-height: 1.5; color: var(--graphite); max-width: 62ch; }
	.stage { display: grid; aspect-ratio: 4 / 3; overflow: hidden; background: #fff; border: 1px solid var(--line); border-radius: 4px; box-shadow: 0 18px 40px -24px rgb(74 58 32 / 0.35); }
	.stage img { grid-area: 1 / 1; width: 100%; height: 100%; min-height: 0; object-fit: cover; visibility: hidden; opacity: 0; transition: opacity 0.3s var(--ease); }
	.stage img.on { visibility: visible; opacity: 1; }
	/* The mini PC fills its photo to the edge, so it gets some white around it. */
	.stage .minipc { object-fit: contain; padding: 5%; }
	/* Its shadow runs out of the photo. The mask ends it softly on the white. */
	.minipc { mask: linear-gradient(to left, transparent 5%, #000 10%), linear-gradient(to top, transparent 10.5%, #000 15%); mask-composite: intersect; }
	.box { grid-template-columns: auto 6.5rem minmax(0, 1fr) auto; column-gap: 1rem; }
	.thumb { position: relative; width: 6.5rem; height: 6.5rem; background: #fff; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
	.thumb img { width: 100%; height: 100%; object-fit: cover; }
	.thumb .minipc { object-fit: contain; padding: 4%; }
	/* This photo shows the accessories too. The thumbnail shows only the board. */
	.thumb .zimaboard { position: absolute; max-width: none; width: 274%; height: auto; left: -1%; top: -28%; }
	.ready { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: clamp(2rem, 4vw, 4rem); align-items: center; padding-block: clamp(2.5rem, 5vw, 4rem); }
	.ready > div { display: grid; gap: 1rem; }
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
	@media (max-width: 60rem) { .pick, .config, .ready { grid-template-columns: minmax(0, 1fr); } aside { position: static; } }
	@media (max-width: 45rem) { .box { grid-template-columns: auto 5rem minmax(0, 1fr); column-gap: 0.75rem; } .box .num { grid-column: 3; } .thumb { width: 5rem; height: 5rem; } .two { grid-template-columns: 1fr; } .extras li { grid-template-columns: 1fr; gap: 0.5rem; padding: 0.9rem 0; } .extras .num { text-align: left; } }
</style>
