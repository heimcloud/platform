<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SHOTS, type ShotId } from '#lib/shots.ts';
	import type { Lang } from '#lib/catalog.ts';
	/** `eager` is for the first picture of a page: it loads at once. */
	let { shot, lang, eager = false, children }: { shot: ShotId; lang: Lang; eager?: boolean; children?: Snippet } = $props();
	const s = $derived(SHOTS[shot]);
</script>

<figure class={s.kind}>
	<div class="frame"><img src={s.src} alt={s.alt[lang]} width={s.w} height={s.h} loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : 'auto'} decoding="async" /></div>
	{#if children}<figcaption>{@render children()}</figcaption>{/if}
</figure>

<style>
	figure { margin: 0; display: grid; grid-template-rows: 1fr auto; gap: 0.875rem; min-width: 0; }
	img { display: block; width: 100%; height: auto; }
	figcaption { font-size: 0.875rem; line-height: 1.5; color: var(--graphite); max-width: 62ch; }
	.frame { overflow: hidden; border: 1px solid var(--line); border-radius: 4px; background: var(--surface); box-shadow: 0 18px 40px -24px rgb(74 58 32 / 0.35); }
	/* Neo's own window corners are part of the picture; the white mat keeps them clear of the frame. */
	.screen .frame { padding: 0.5rem; }
	/* With this padding the frame is as high as the frame of a Neo window next to it. */
	.photo .frame { display: grid; place-items: center; padding: 3.4% 8.5%; }
	/* The shadow of the device runs out of the photo. The mask ends it softly on the white frame. */
	.photo img { mask: linear-gradient(to left, transparent, #000 4.5%), linear-gradient(to top, transparent 1%, #000 8%); mask-composite: intersect; }
	/* The desktop and phone picture is a cut-out with its own shadow, so it stands free. */
	.free .frame { overflow: visible; border: 0; background: none; box-shadow: none; }
	/* That shadow stops hard at the picture's edge, so the last bit fades out. */
	.free img { mask: linear-gradient(to top, transparent, #000 2.2%); }
	/* On a phone a whole desktop window is too small to read. Show its left part larger. */
	@media (max-width: 45rem) { .screen img { aspect-ratio: 1; object-fit: cover; object-position: left top; } }
</style>
