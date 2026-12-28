<script lang="ts">
	import type { HardwareId } from '#lib/catalog.ts';
	import { SHOTS } from '#lib/shots.ts';
	/** A square cut-out of the product photo. `size` is a CSS length. */
	let { id, size }: { id: HardwareId; size: string } = $props();
</script>

<span class="thumb" style:width={size} style:height={size}><img class={id} src={SHOTS[id].src} alt="" width={SHOTS[id].w} height={SHOTS[id].h} /></span>

<style>
	.thumb { position: relative; display: block; flex: none; background: #fff; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
	img { display: block; width: 100%; height: 100%; object-fit: cover; }
	/* The shadow of the mini PC runs out of the photo. The mask ends it softly on the white. */
	.minipc { object-fit: contain; padding: 4%; mask: linear-gradient(to left, transparent 5%, #000 10%), linear-gradient(to top, transparent 10.5%, #000 15%); mask-composite: intersect; }
	/* This photo shows the accessories too. The thumbnail shows only the board. */
	.zimaboard { position: absolute; max-width: none; width: 274%; height: auto; left: -1%; top: -28%; }
</style>
