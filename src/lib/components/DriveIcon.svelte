<script lang="ts">
	import type { StorageId } from '#lib/catalog.ts';
	let { id }: { id: StorageId } = $props();
</script>

<svg width="48" height="36" viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">
	{#if id === 'own'}
		<rect x="4" y="6.5" width="40" height="23" rx="2" stroke-dasharray="3.5 3" />
		<path d="M24 14v8M20 18h8" />
	{:else if id === 'nvme1' || id === 'nvme2'}
		<!-- An M.2 stick: gold contacts with a notch, chips, and the half hole for the screw. -->
		<path d="M4 11.5h40v4.2a2.3 2.3 0 0 0 0 4.6v4.2H4z" fill="#fff" />
		<path d="M4 13.5h3M4 15.5h3M4 17.5h3M4 21.5h3" stroke="#a9761b" />
		<rect x="10" y="14.5" width="7" height="7" fill="currentColor" stroke="none" />
		<rect x="20" y="14.5" width="9" height="7" fill={id === 'nvme2' ? 'currentColor' : 'none'} />
		<rect x="31.5" y="14.5" width="8" height="7" fill={id === 'nvme2' ? 'currentColor' : 'none'} />
	{:else}
		<!-- A 3.5" drive seen from above: platter, arm, four screws. -->
		<rect x="5" y="3.5" width="38" height="29" rx="2" fill="#fff" />
		<circle cx="20" cy="18" r="10.5" />
		<circle cx="20" cy="18" r={id === 'hdd8' ? 6.5 : 0} />
		<circle cx="20" cy="18" r="2.5" fill="currentColor" stroke="none" />
		<path d="M37 27.5l-3-3.5L24 17" />
		<circle cx="36.5" cy="27" r="2.25" fill="currentColor" stroke="none" />
		<path d="M38.5 7.5h.01M8.5 29h.01" stroke-width="2" stroke-linecap="round" />
	{/if}
</svg>
