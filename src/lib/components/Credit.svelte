<script lang="ts">
	import { PHOTOS, type PhotoId } from '#lib/credits.ts';
	import type { Lang } from '#lib/catalog.ts';
	let { photo, lang }: { photo: PhotoId; lang: Lang } = $props();
	const p = $derived(PHOTOS[photo]);
</script>

<span>{lang === 'de' ? 'Foto' : 'Photo'}: <a href={p.url}>{p.author}</a>, <a class="licence" href={p.licenceUrl}>{p.licence}</a></span>
<style>
	.licence { white-space: nowrap; }
</style>
