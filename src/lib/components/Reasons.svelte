<script lang="ts">
	import type { Lang } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	/** Why Heimcloud is a Verein. The home page and the club page show the same three reasons. */
	let { lang }: { lang: Lang } = $props();
</script>

<ul>{#each dict[lang].home.why as w (w.t)}<li><h3>{w.t}</h3><p class="muted">{w.d}</p></li>{/each}</ul>
<p class="costs muted">{dict[lang].home.whyCosts}</p>

<style>
	ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2rem clamp(1.5rem, 3vw, 2.75rem); }
	li { display: grid; gap: 0.625rem; align-content: start; padding-top: 1.125rem; border-top: 2px solid var(--red); }
	.costs { margin-top: 2rem; padding-top: 1.25rem; border-top: 1px solid var(--line); max-width: 78ch; font-size: 0.9375rem; line-height: 1.6; }
	@media (max-width: 60rem) { ul { grid-template-columns: minmax(0, 1fr); } }
</style>
