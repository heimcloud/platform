<script lang="ts">
	import type { HardwareId } from '#lib/catalog.ts';
	/** A small line drawing of the two boards. The mini PC has a photo instead. */
	let { board }: { board: Exclude<HardwareId, 'minipc'> } = $props();

	type P = [x: number, y: number, z: number];
	// Isometric: x runs down to the right, y down to the left, z up. Units are millimetres.
	const at = ([x, y, z]: P) => `${((x - y) * 0.866).toFixed(1)} ${((x + y) * 0.5 - z).toFixed(1)}`;
	const face = (...p: P[]) => `M${p.map(at).join('L')}Z`;
	const top = (x: number, y: number, z: number, w: number, d: number) => face([x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]);
	const left = (x: number, y: number, z: number, w: number, h: number) => face([x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]);
	const right = (x: number, y: number, z: number, d: number, h: number) => face([x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]);
	const line = (a: P, b: P) => `M${at(a)}L${at(b)}`;
	const range = (n: number) => Array.from({ length: n }, (_, i) => i);
</script>

{#snippet block(x: number, y: number, z: number, w: number, d: number, h: number)}
	<path class="top" d={top(x, y, z + h, w, d)} /><path class="left" d={left(x, y + d, z, w, h)} /><path class="right" d={right(x + w, y, z, d, h)} />
{/snippet}

{#if board === 'zimaboard'}
	<svg viewBox="-78 -36 206 154" aria-hidden="true">
		{@render block(0, 0, 0, 138, 80, 30)}
		<path class="fine" d={range(11).map((i) => line([4, 6 + i * 6.8, 30], [134, 6 + i * 6.8, 30])).join('')} />
		<!-- two network ports, two USB ports, power -->
		<path class="port" d={left(12, 80, 7, 17, 14) + left(33, 80, 7, 17, 14) + left(60, 80, 7, 15, 6) + left(60, 80, 16, 15, 6) + left(84, 80, 9, 18, 6) + left(112, 80, 9, 9, 9)} />
		<!-- PCIe slot -->
		<path class="port" d={right(138, 18, 12, 44, 5)} />
		<circle class="led" cx={at([128, 80, 21]).split(' ')[0]} cy={at([128, 80, 21]).split(' ')[1]} r="1.6" />
	</svg>
{:else}
	<svg viewBox="-100 -94 208 214" aria-hidden="true">
		<!-- two drives upright in the open frame -->
		{@render block(0, 0, 0, 120, 74, 5)}
		{#each [6, 42] as y (y)}
			{@render block(6, y, 9, 108, 24, 88)}
			<path class="fine" d={left(16, y + 24, 22, 88, 62) + line([16, y + 24, 36], [104, y + 24, 36])} />
		{/each}
		<path class="post" d={line([2, 72, 5], [2, 72, 104]) + line([118, 72, 5], [118, 72, 104]) + line([118, 2, 5], [118, 2, 104]) + line([2, 72, 104], [118, 72, 104]) + line([118, 72, 104], [118, 2, 104])} />
		<!-- the board in front -->
		{@render block(14, 82, 0, 104, 36, 16)}
		<path class="fine" d={range(4).map((i) => line([18, 89 + i * 7.4, 16], [114, 89 + i * 7.4, 16])).join('')} />
		<path class="port" d={left(24, 118, 3, 15, 10) + left(48, 118, 5, 12, 5) + left(68, 118, 5, 10, 5)} />
		<circle class="led" cx={at([108, 118, 8]).split(' ')[0]} cy={at([108, 118, 8]).split(' ')[1]} r="1.8" />
	</svg>
{/if}

<style>
	svg { display: block; width: 100%; height: 100%; fill: none; stroke: var(--ink); stroke-width: 1.2; stroke-linejoin: round; stroke-linecap: round; }
	.top { fill: var(--surface); }
	.left { fill: #f1efe9; }
	.right { fill: #e3e0d8; }
	.fine { stroke-width: 0.6; }
	.post { stroke-width: 2.4; }
	.port { fill: var(--ink); }
	.led { fill: var(--red); stroke: none; }
</style>
