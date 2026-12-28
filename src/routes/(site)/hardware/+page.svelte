<script lang="ts">
	import { invalidate } from '$app/navigation';
	import BoxThumb from '#lib/components/BoxThumb.svelte';
	import CadenceTag from '#lib/components/CadenceTag.svelte';
	import ConfiguratorBar from '#lib/components/ConfiguratorBar.svelte';
	import Credit from '#lib/components/Credit.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { priceCart, type Cart } from '#lib/cart.ts';
	import { patchCart } from '#lib/cartCookie.ts';
	import { HARDWARE, STORAGE, type HardwareId, type StorageId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { SHOTS } from '#lib/shots.ts';
	let { data } = $props();
	const BOXES = Object.keys(HARDWARE) as HardwareId[];
	const PICTURES = [...new Set(BOXES.map((id) => HARDWARE[id].photo))];
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.hw);
	const init = () => data.cart.hardware ?? { base: 'zimablade8' as HardwareId, storage: 'nvme1' as StorageId };
	let base = $state<HardwareId>(init().base);
	let storage = $state<StorageId>(init().storage);
	const photo = $derived(HARDWARE[base].photo);
	const drives = $derived(HARDWARE[base].storage as readonly StorageId[]);
	$effect(() => {
		if (!drives.includes(storage)) storage = 'nvme1';
	});
	const cart = $derived<Cart>({ ...data.cart, hardware: { base, storage: drives.includes(storage) ? storage : 'nvme1' } });
	/** The box counts as chosen after a click on it or on a way forward, not from only looking at the page. */
	function save() {
		if (patchCart({ hardware: cart.hardware })) void invalidate('app:cart');
	}
</script>

<svelte:head><title>{t.title} · Heimcloud</title><meta name="description" content={t.lead} /></svelte:head>
<ConfiguratorBar {cart} {lang} page="hardware" form="box" onleave={save} />
<div class="wrap page-head"><h1>{t.title}</h1><p class="lead">{t.lead}</p></div>

<form method="POST" action="/hardware" class="wrap below-bar" id="box" onchange={save}>
	<div class="pick">
		<!-- All photos are there from the start, so a click changes the picture at once. -->
		<figure>
			<div class="stage">{#each PICTURES as id (id)}<img class={[id, { on: id === photo }]} src={SHOTS[id].src} alt={SHOTS[id].alt[lang]} width={SHOTS[id].w} height={SHOTS[id].h} fetchpriority={id === photo ? 'high' : 'auto'} />{/each}</div>
			<figcaption>{t.photo[photo]} <Credit {photo} {lang} /></figcaption>
		</figure>
		<fieldset>
			<legend>{t.base} <CadenceTag kind="once" {lang} /></legend>
			<div class="choices">
				{#each BOXES as id (id)}
					{const h = $derived(HARDWARE[id])}
					<label class="choice box"><input type="radio" name="base" value={id} bind:group={base} /><BoxThumb {id} size="var(--thumb)" /><span><strong>{h.name[lang]}</strong><p>{h.fit[lang]}</p><span class="specs mono">{h.specs[lang].join(' · ')}</span></span><span class="num">{chf(h.price)}</span></label>
				{/each}
			</div>
		</fieldset>
	</div>
	<div class="config">
		<div>
			<fieldset id="storage" class="below-bar">
				<legend>{t.storage} <CadenceTag kind="once" {lang} /></legend>
				<div class="choices two">
					{#each drives as id (id)}
						<label class="choice"><input type="radio" name="storage" value={id} bind:group={storage} /><span><strong>{STORAGE[id].name[lang]}</strong><p>{STORAGE[id].means[lang]}</p></span><span class="num">{STORAGE[id].price ? `+ ${chf(STORAGE[id].price)}` : c.common.free}</span></label>
					{/each}
				</div>
				{#if cart.hardware?.storage === 'own'}<p class="note warn gap" role="status">{t.ownNote} {t.ownPick}</p>
				{:else if base !== 'minipc'}<p class="small muted gap">{t.adapter}</p>{/if}
			</fieldset>
		</div>
		<aside class="panel">
			<h2>{t.yourBox}</h2>
			<Summary lines={priceCart(cart).lines} existingDomain={cart.existingDomain} {lang} brief />
			<div class="go">
				<button class="btn primary" name="to" value="club">{t.next}<Icon name="arrow" /></button>
				<button class="btn quiet" name="to" value="checkout">{t.skip}<Icon name="arrow" /></button>
			</div>
			<p class="small muted">{t.servicesHint} {t.note}</p>
		</aside>
	</div>
</form>

{#if cart.hardware?.storage !== 'own'}
<section class="wrap ready" aria-labelledby="ready">
	<div><h2 id="ready">{t.neoTitle}</h2><p class="lead">{t.neo}</p></div>
	<Shot shot="services" {lang} />
</section>
{/if}

<style>
	.pick { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 6fr); gap: clamp(2rem, 4vw, 3.5rem); align-items: start; padding-bottom: clamp(2.5rem, 5vw, 4rem); }
	figure { margin: 0; display: grid; gap: 0.875rem; }
	figcaption { font-size: 0.875rem; line-height: 1.5; color: var(--graphite); max-width: 62ch; }
	.stage { display: grid; aspect-ratio: 4 / 3; overflow: hidden; background: #fff; border: 1px solid var(--line); border-radius: 4px; box-shadow: 0 18px 40px -24px rgb(74 58 32 / 0.35); }
	.stage img { grid-area: 1 / 1; width: 100%; height: 100%; min-height: 0; object-fit: cover; visibility: hidden; opacity: 0; transition: opacity 0.3s var(--ease); }
	.stage img.on { visibility: visible; opacity: 1; }
	/* The photo is square. The empty part at its top is cut off, not the parts at the bottom. */
	.stage .zimablade { object-position: 50% 83%; }
	/* The mini PC fills its photo to the edge, so it gets some white around it. */
	.stage .minipc { object-fit: contain; padding: 5%; }
	/* Its shadow runs out of the photo. The mask ends it softly on the white. */
	.stage .minipc { mask: linear-gradient(to left, transparent 5%, #000 10%), linear-gradient(to top, transparent 10.5%, #000 15%); mask-composite: intersect; }
	.box { --thumb: 6.5rem; grid-template-columns: auto auto minmax(0, 1fr) auto; column-gap: 1rem; }
	.ready { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: clamp(2rem, 4vw, 4rem); align-items: center; padding-block: clamp(2.5rem, 5vw, 4rem); }
	.ready > div { display: grid; gap: 1rem; }
	.config { display: grid; grid-template-columns: minmax(0, 8fr) minmax(18rem, 4fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	legend { display: flex; align-items: center; gap: 0.625rem; font-size: 1.375rem; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 1rem; }
	.specs { display: block; margin-top: 0.5rem; font-size: 0.8125rem; color: var(--ink); line-height: 1.6; }
	.two { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2rem; }
	.gap { margin-top: 1rem; }
	aside { position: sticky; top: calc(var(--bar) + 1.5rem); max-height: calc(100dvh - var(--bar) - 3rem); overflow-y: auto; scrollbar-width: thin; display: grid; gap: 1rem; }
	.go { display: grid; gap: 0.5rem; }
	aside h2 { font-size: 1.25rem; }
	@media (max-width: 60rem) { .pick, .config, .ready { grid-template-columns: minmax(0, 1fr); } aside { position: static; max-height: none; } }
	@media (max-width: 45rem) { .box { --thumb: 5rem; grid-template-columns: auto auto minmax(0, 1fr); column-gap: 0.75rem; } .box .num { grid-column: 3; } .two { grid-template-columns: 1fr; } }
</style>
