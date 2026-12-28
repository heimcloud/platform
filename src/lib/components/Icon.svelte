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
		bag: 'M4 7h12l-1 10H5zM7 7V5.5a3 3 0 0 1 6 0V7',
		globe: 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M3 10h14M10 3c-4 4-4 10 0 14M10 3c4 4 4 10 0 14',
		streamproxy: 'M3 7h11M11 4l3 3-3 3M17 13H6M9 10l-3 3 3 3',
		llm: 'M10 3l1.9 5.1L17 10l-5.1 1.9L10 17l-1.9-5.1L3 10l5.1-1.9z',
		vpn: 'M10 3l6 2v5c0 3.6-2.4 6-6 7-3.6-1-6-3.4-6-7V5z',
		backup: 'M3 4h14v4H3zM4.5 8v8h11V8M8 11.5h4',
		mail: 'M3 5h14v10H3zM3.5 5.5L10 11l6.5-5.5'
	};
	let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d={paths[name]} /></svg>
