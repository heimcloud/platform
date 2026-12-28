<script lang="ts">
	import CadenceTag from '#lib/components/CadenceTag.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { MAX_DOMAINS } from '#lib/cart.ts';
	import { POPULAR_TLDS, domainPrice, normalizeOwnDomain, type Lang } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { lang, domains = $bindable(), existing = $bindable() }: { lang: Lang; domains: string[]; existing: string | undefined } = $props();
	const c = $derived(dict[lang]);
	const t = $derived(c.club);
	const FIRST = 6;

	const start = () => (existing && !domains.length ? 'own' : 'new');
	let mode = $state<'new' | 'own'>(start());
	let query = $state('');
	let tld = $state('');
	let busy = $state(false);
	let problem = $state('');
	let mock = $state(false);
	let all = $state(false);
	let results = $state<{ domain: string; status: 'free' | 'taken' | 'unknown'; price: number | null }[]>([]);
	let latest = 0;
	async function search() {
		const typed = query.trim();
		if (!typed) return;
		const mine = ++latest;
		busy = true;
		let bad = '', found: typeof results = [];
		try {
			const r = await fetch(`/api/domains/check?query=${encodeURIComponent(typed.includes('.') || !tld ? typed : `${typed}.${tld}`)}`);
			if (r.status === 400) bad = t.domBad;
			else if (!r.ok) bad = t.domFail;
			else {
				const body = await r.json();
				if (mine !== latest) return;
				({ results: found, mock } = body);
			}
		} catch {
			bad = t.domFail;
		}
		// A slow answer must not replace the answer to a newer search.
		if (mine !== latest) return;
		busy = false;
		all = false;
		problem = bad;
		results = found;
	}
	function pickTld(x: string) {
		tld = tld === x ? '' : x;
		// "muster.ch" and a click on ".com" means "muster.com".
		if (query.includes('.')) query = query.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('.')[0];
		void search();
	}
	const full = $derived(domains.length >= MAX_DOMAINS);
	function toggle(d: string) {
		if (domains.includes(d)) domains = domains.filter((x) => x !== d);
		else if (!full) {
			domains = [...domains, d];
			if (existing === d) existing = undefined;
		}
	}

	let own = $state('');
	let ownBad = $state(false);
	function bring() {
		const d = normalizeOwnDomain(own);
		ownBad = !d;
		if (!d) return;
		existing = d;
		domains = domains.filter((x) => x !== d);
		own = '';
	}
</script>

<div class="chooser">
	<fieldset class="tabs">
		<legend class="visually-hidden">{t.domTitle}</legend>
		<label><input type="radio" name="domain-mode" value="new" bind:group={mode} />{t.domNew}</label>
		<label><input type="radio" name="domain-mode" value="own" bind:group={mode} />{t.domOwn}</label>
	</fieldset>

	{#if mode === 'new'}
		<p class="small muted">{t.domLead}</p>
		<form class="search" onsubmit={(e) => { e.preventDefault(); void search(); }}>
			<label class="visually-hidden" for="q">{t.domLabel}</label>
			<input id="q" class="mono" bind:value={query} placeholder={t.domPlaceholder} autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="80" />
			<button class="btn" disabled={busy}>{busy ? t.domBusy : t.domSearch}</button>
		</form>
		<div class="tlds" role="group" aria-label={t.domTlds}>
			{#each POPULAR_TLDS as x (x)}<button type="button" class="mono" aria-pressed={tld === x} onclick={() => pickTld(x)}>.{x}</button>{/each}
		</div>
		<div aria-live="polite">
			{#if problem}<p class="note bad">{problem}</p>{/if}
			{#if results.length}
				<ul class={['results', { busy }]}>
					{#each all ? results : results.slice(0, FIRST) as r (r.domain)}
						{const added = $derived(domains.includes(r.domain))}
						<li>
							<span class="mono name">{r.domain}</span>
							{#if r.status === 'taken'}<span class="tag">{t.taken}</span><span></span>
							{:else if r.price === null}<span class="tag">{t.noPrice}</span><span></span>
							{:else}
								<span class="tag {r.status === 'free' ? 'good' : 'warn'}">{r.status === 'free' ? t.free : t.unknown}</span>
								<span class="buy"><span class="num">{chf(r.price)}</span><CadenceTag kind="year" {lang} /><button type="button" class="btn sm quiet" aria-pressed={added} disabled={full && !added} onclick={() => toggle(r.domain)}><Icon name={added ? 'check' : 'plus'} size={16} />{added ? c.common.added : t.add}<span class="visually-hidden">{r.domain}</span></button></span>
							{/if}
						</li>
					{/each}
				</ul>
				{#if !all && results.length > FIRST}<p><button type="button" class="link small" onclick={() => (all = true)}>{t.domMore(results.length)}</button></p>{/if}
				<p class="small muted">{mock ? t.mock : t.live}</p>
			{/if}
		</div>
		{#if full}<p class="note warn">{t.domFull(MAX_DOMAINS)}</p>{/if}
		<p class="small muted">{t.domIncl}</p>
	{:else}
		<p class="small muted">{t.ownLead}</p>
		<form class="search" onsubmit={(e) => { e.preventDefault(); bring(); }}>
			<label class="visually-hidden" for="own">{t.ownLabel}</label>
			<input id="own" class="mono" bind:value={own} placeholder={t.ownPlaceholder} inputmode="url" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="253" aria-invalid={ownBad} aria-describedby={ownBad ? 'own-bad' : undefined} />
			<button class="btn">{t.ownSet}</button>
		</form>
		{#if ownBad}<p class="note bad" id="own-bad" role="alert">{t.ownBad}</p>{/if}
	{/if}

	{#if existing || domains.length}
		<div class="chosen">
			<h3>{t.domChosen}</h3>
			<ul>
				{#if existing}
					<li><Icon name="globe" /><span class="mono name">{existing}</span><span class="small muted">{t.ownTag}</span><span class="cost"><span class="num">{chf(0)}</span></span>{@render remove(existing, () => (existing = undefined))}</li>
				{/if}
				{#each domains as d (d)}
					<li><Icon name="globe" /><span class="mono name">{d}</span><span class="small muted">{t.newTag}</span><span class="cost"><span class="num">{chf(domainPrice(d) ?? 0)}</span><CadenceTag kind="year" {lang} /></span>{@render remove(d, () => toggle(d))}</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

{#snippet remove(name: string, go: () => void)}
	<button type="button" class="drop" onclick={go} title={c.common.remove}><Icon name="close" size={16} /><span class="visually-hidden">{c.common.remove}: {name}</span></button>
{/snippet}

<style>
	.chooser { display: grid; gap: 1rem; min-width: 0; }
	.chooser p { margin: 0; }
	.tabs { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--ink); border-radius: 3px; overflow: hidden; }
	.tabs label { position: relative; display: grid; place-items: center; min-height: 2.75rem; padding: 0.5rem 0.75rem; font-size: 0.9375rem; font-weight: 550; line-height: 1.25; text-align: center; cursor: pointer; transition: background 0.2s var(--ease), color 0.2s var(--ease); }
	.tabs label + label { border-left: 1px solid var(--ink); }
	.tabs label:hover { background: var(--surface); }
	.tabs label:has(:checked) { background: var(--ink); color: var(--paper); }
	.tabs label:has(:focus-visible) { outline: 2px solid var(--red); outline-offset: -4px; }
	.tabs input { position: absolute; opacity: 0; pointer-events: none; }
	.search { display: grid; grid-template-columns: 1fr auto; gap: 0.5rem; }
	.search input { font-family: var(--mono); font-size: 1rem; min-height: 3.25rem; }
	.search .btn { min-width: 7rem; }
	.tlds { display: flex; flex-wrap: wrap; gap: 0.375rem; }
	.tlds button { min-height: 2.25rem; padding: 0.25rem 0.625rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--surface); color: var(--ink); font-size: 0.8125rem; cursor: pointer; transition: border-color 0.2s var(--ease); }
	.tlds button:hover { border-color: var(--ink); }
	.tlds button[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
	.results { border-top: 1px solid var(--line-strong); margin-bottom: 0.75rem; transition: opacity 0.2s; }
	.results.busy { opacity: 0.5; }
	.results li { display: grid; grid-template-columns: minmax(0, 1fr) auto 19.5rem; gap: 0.25rem 1.25rem; align-items: center; min-height: 3.25rem; padding: 0.375rem 0; border-bottom: 1px solid var(--line); }
	.name { overflow-wrap: anywhere; }
	.buy { display: grid; grid-template-columns: 1fr auto 8.25rem; gap: 0.625rem; align-items: center; }
	.buy .num { text-align: right; }
	.link + :global(*), p + p { margin-top: 0.5rem; }
	h3 { font-size: 0.9375rem; margin-bottom: 0.5rem; }
	.chosen li { display: grid; grid-template-columns: auto minmax(0, auto) 1fr auto auto; gap: 0.25rem 0.75rem; align-items: center; min-height: 3rem; padding: 0.25rem 0.25rem 0.25rem 0.75rem; background: var(--surface); border: 1px solid var(--line-strong); }
	.chosen li + li { border-top: 0; }
	.cost { display: flex; align-items: center; gap: 0.625rem; }
	.drop { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; padding: 0; border: 0; background: none; color: var(--graphite); cursor: pointer; }
	.drop:hover { color: var(--red); }
	@media (max-width: 45rem) {
		.tlds { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin-inline: calc(-1 * var(--gutter)); padding-inline: var(--gutter); }
		.tlds button { flex: none; min-height: 2.75rem; }
		.results li { grid-template-columns: 1fr auto; padding: 0.625rem 0; }
		.buy { grid-column: 1 / -1; grid-template-columns: auto 1fr auto; }
		.search .btn { min-width: 0; }
		.chosen li { grid-template-columns: auto minmax(0, 1fr) auto; padding-block: 0.5rem; }
		.chosen .small { display: none; }
		.cost { grid-column: 2; grid-row: 2; }
		.drop { grid-column: 3; grid-row: 1 / 3; }
	}
</style>
