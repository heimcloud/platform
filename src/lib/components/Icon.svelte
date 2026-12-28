<script lang="ts">
	const paths = {
		arrow: 'M4 10h12M11 5l5 5-5 5',
		check: 'M4 10.5l4 4 8-9',
		plus: 'M10 4v12M4 10h12',
		close: 'M5 5l10 10M15 5L5 15',
		copy: 'M7 7V4h9v9h-3M4 7h9v9H4z',
		external: 'M8 4H4v12h12v-4M11 4h5v5M16 4l-7 7',
		print: 'M6 8V3h8v5M6 14H3V8h14v6h-3M6 12h8v5H6z',
		menu: 'M3 6h14M3 10h14M3 14h14',
		bag: 'M4 7h12l-1 10H5zM7 7V5.5a3 3 0 0 1 6 0V7'
	};
	let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d={paths[name]} /></svg>
