<script lang="ts">
	import { HARDWARE, type HardwareId } from '#lib/catalog.ts';
	import { SHOTS } from '#lib/shots.ts';
	/** A square cut-out of the product photo. `size` is a CSS length. */
	let { id, size }: { id: HardwareId; size: string } = $props();
	const photo = $derived(HARDWARE[id].photo);
	const shot = $derived(SHOTS[photo]);
</script>

<span class="thumb" style:width={size} style:height={size}><img class={photo} src={shot.src} alt="" width={shot.w} height={shot.h} /></span>

<style>
	.thumb { position: relative; display: block; flex: none; background: #fff; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
	img { display: block; width: 100%; height: 100%; object-fit: cover; }
	/* The shadow of the mini PC runs out of the photo. The mask ends it softly on the white. */
	.minipc { object-fit: contain; padding: 4%; mask: linear-gradient(to left, transparent 5%, #000 10%), linear-gradient(to top, transparent 10.5%, #000 15%); mask-composite: intersect; }
</style>
