<script lang="ts">
	import Credit from '#lib/components/Credit.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Reasons from '#lib/components/Reasons.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { MAX_DOMAINS, emptyCart, priceCart } from '#lib/cart.ts';
	import { PLANS, SERVICE_ORDER, plan, type PlanId, type ServiceId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.club);
	const picks = $state<Record<ServiceId, string>>(Object.fromEntries(SERVICE_ORDER.map((s) => [s, data.cart.plans.find((p: PlanId) => plan(p).service === s) ?? ''])) as Record<ServiceId, string>);
	const first = () => [...data.cart.domains];
	let domains = $state<string[]>(first());
	const plansFor = (s: ServiceId) => (Object.keys(PLANS) as PlanId[]).filter((p) => plan(p).service === s);
	const lines = $derived(priceCart({ ...emptyCart(), plans: Object.values(picks).filter(Boolean) as PlanId[], domains }).lines);

	let query = $state('');
	let busy = $state(false);
	let problem = $state('');
	let mock = $state(false);
	let results = $state<{ domain: string; status: 'free' | 'taken' | 'unknown'; price: number | null }[]>([]);
	async function search() {
		if (!query.trim()) return;
		busy = true;
		problem = '';
		try {
			const r = await fetch(`/api/domains/check?query=${encodeURIComponent(query)}`);
			if (r.status === 400) problem = t.domBad;
			else if (!r.ok) problem = t.domFail;
			else ({ results, mock } = await r.json());
			if (problem) results = [];
		} catch {
			problem = t.domFail;
		} finally {
			busy = false;
		}
	}
	const toggle = (d: string) => (domains = domains.includes(d) ? domains.filter((x) => x !== d) : [...domains, d].slice(0, MAX_DOMAINS));
</script>

<svelte:head><title>{t.title} · Heimcloud</title><meta name="description" content={t.lead} /></svelte:head>
<div class="wrap page-head head"><img src="/images/heimcloud-logo.svg" alt="" width="128" height="128" /><div><h1>{t.title}</h1><p class="lead">{t.lead}</p><p class="row"><a class="btn quiet" href="#club">{t.choose}</a><a href="#verein">{c.home.whyMore}</a></p></div></div>

<section class="fit" aria-labelledby="fit">
	<img class="lake" src="/images/photos/swiss-alps.jpg" alt="" width="1920" height="1083" decoding="async" />
	<div class="wrap inner">
		<Shot shot="access" {lang} eager>{t.accessCaption}</Shot>
		<div>
			<p class="small muted by">{c.home.vereinPhoto} <Credit photo="alps" {lang} /></p>
			<h2 id="fit">{t.accessTitle}</h2>
			<dl>{#each t.access as a (a.t)}<div><dt>{a.t}</dt><dd>{a.d}</dd></div>{/each}</dl>
		</div>
	</div>
</section>

<div class="wrap cols">
	<form method="POST" id="club" class="services">
		{#each domains as d (d)}<input type="hidden" name="domain" value={d} />{/each}
		{#each SERVICE_ORDER as s (s)}
			<fieldset id={s}>
				<legend class="visually-hidden">{t.s[s].t}</legend>
				<div class="about">
					<h2>{t.s[s].t}</h2>
					<p>{t.s[s].d}</p>
					<p class="small muted">{t.s[s].f}{#if s === 'vpn'}{' '}<a href="https://airvpn.org/client/">airvpn.org/client</a>{/if}</p>
				</div>
				<div class="choices">
					{#each plansFor(s) as p (p)}
						<label class="choice"><input type="radio" name="plan_{s}" value={p} bind:group={picks[s]} /><span>{t.planLabel[p]}</span><span class="num">{chf(plan(p).price)}<small>{c.common[plan(p).interval]}</small></span></label>
					{/each}
					<label class="choice none"><input type="radio" name="plan_{s}" value="" bind:group={picks[s]} /><span>{t.none}</span><span></span></label>
				</div>
			</fieldset>
		{/each}
	</form>

	<section class="domains" id="domains" aria-labelledby="dom">
		<h2 id="dom">{t.domTitle}</h2>
		<p>{t.domLead}</p>
		<form class="search" onsubmit={(e) => { e.preventDefault(); search(); }}>
			<label class="visually-hidden" for="q">{t.domTitle}</label>
			<input id="q" class="mono" bind:value={query} placeholder={t.domPlaceholder} autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="80" />
			<button class="btn" disabled={busy}>{busy ? t.domBusy : t.domSearch}</button>
		</form>
		<div aria-live="polite">
			{#if problem}<p class="note bad">{problem}</p>{/if}
			{#if results.length}
				<ul class={['results', { busy }]}>
					{#each results as r (r.domain)}
						<li>
							<span class="mono name">{r.domain}</span>
							{#if r.status === 'taken'}<span class="tag">{t.taken}</span><span></span>
							{:else if r.price === null}<span class="tag">{t.noPrice}</span><span></span>
							{:else}
								<span class="tag {r.status === 'free' ? 'good' : 'warn'}">{r.status === 'free' ? t.free : t.unknown}</span>
								<span class="buy"><span class="num">{chf(r.price)}</span><button type="button" class="btn sm quiet" aria-pressed={domains.includes(r.domain)} onclick={() => toggle(r.domain)}><Icon name={domains.includes(r.domain) ? 'check' : 'plus'} size={16} />{domains.includes(r.domain) ? c.common.added : t.add}<span class="visually-hidden">{r.domain}</span></button></span>
							{/if}
						</li>
					{/each}
				</ul>
				<p class="small muted">{mock ? t.mock : t.live}</p>
			{/if}
		</div>
		<p class="small muted">{t.domIncl}</p>
	</section>

	<aside class="panel">
		<h2>{t.summary}</h2>
		{#if lines.length}
			<Summary {lines} {lang} />
		{:else}<p class="muted">{t.nothing}</p>{/if}
		<button class="btn primary" form="club" disabled={!lines.length}>{c.common.continue}</button>
	</aside>
</div>

<section class="why" id="verein" aria-labelledby="why">
	<div class="wrap">
		<h2 id="why">{c.home.vereinTitle}</h2>
		<p class="lead">{c.home.verein}</p>
		<Reasons {lang} />
	</div>
</section>

<style>
	.head { grid-template-columns: auto minmax(0, 1fr); gap: clamp(1.25rem, 3vw, 2.5rem); align-items: center; }
	.head > img { width: clamp(4.5rem, 10vw, 8rem); height: auto; }
	.head > div { display: grid; gap: 1.25rem; }
	.head p { margin: 0; }
	.head .row { gap: 0.75rem 1.5rem; max-width: none; }
	.why { border-top: 1px solid var(--line); background: #fcfbf9; padding-block: clamp(3rem, 7vw, 5.5rem); }
	.why > div { display: grid; gap: 1.25rem; }
	.why :global(ul) { margin-top: 1.25rem; }
	.fit { padding-bottom: clamp(3rem, 7vw, 5.5rem); }
	.lake { display: block; width: 100%; height: clamp(11rem, 22vw, 19rem); object-fit: cover; object-position: 50% 56%; }
	.inner { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 2rem clamp(1.5rem, 4vw, 3.5rem); align-items: start; }
	/* The screenshot stands in front of the lake. */
	.inner > :global(figure) { margin-top: clamp(-7rem, -8vw, -3rem); position: relative; }
	.by { margin-top: 0.75rem; }
	.inner h2 { margin-top: 1.75rem; font-size: 1.5rem; }
	dl { margin: 1.25rem 0 0; }
	dl div { display: grid; grid-template-columns: 7rem 1fr; gap: 1rem; padding: 0.75rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; line-height: 1.5; }
	dt { font-weight: 600; }
	dd { margin: 0; color: var(--graphite); }
	.cols { display: grid; grid-template-columns: minmax(0, 8fr) minmax(17rem, 4fr); grid-template-areas: 'services aside' 'domains aside'; grid-template-rows: auto 1fr; gap: 0 clamp(2rem, 5vw, 4.5rem); padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.services { grid-area: services; }
	.domains { grid-area: domains; border-top: 1px solid var(--ink); padding-top: 2.25rem; display: grid; gap: 1.125rem; align-content: start; }
	fieldset { display: grid; grid-template-columns: 1fr minmax(17rem, 1fr); gap: 1.25rem 2.5rem; padding: 2.25rem 0; border-top: 1px solid var(--ink); }
	.about { display: grid; gap: 0.75rem; align-content: start; }
	.about h2 { font-size: 1.5rem; }
	.about p { font-size: 0.9375rem; line-height: 1.55; margin: 0; }
	.about .small { font-size: 0.875rem; }
	.choices { align-self: start; border-top-color: var(--line); }
	.choice small { color: var(--graphite); margin-left: 0.35rem; }
	.none { color: var(--graphite); }
	.search { display: grid; grid-template-columns: 1fr auto; gap: 0.5rem; }
	.search input { font-family: var(--mono); font-size: 1rem; }
	.results { border-top: 1px solid var(--line-strong); margin-bottom: 0.75rem; transition: opacity 0.2s; }
	.results.busy { opacity: 0.5; }
	.results li { display: grid; grid-template-columns: minmax(0, 1fr) 7.5rem 14rem; gap: 0.25rem 1.25rem; align-items: center; min-height: 3.25rem; padding: 0.375rem 0; border-bottom: 1px solid var(--line); }
	.name { overflow-wrap: anywhere; }
	.buy { display: flex; gap: 0.875rem; justify-content: flex-end; align-items: center; }
	aside { grid-area: aside; position: sticky; top: 1.5rem; align-self: start; display: grid; gap: 1rem; }
	aside h2 { font-size: 1.25rem; }
	@media (max-width: 64rem) { .cols { grid-template-columns: 1fr; grid-template-areas: 'services' 'domains' 'aside'; grid-template-rows: none; } aside { position: static; margin-top: 2.5rem; } }
	@media (max-width: 60rem) { .inner { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 45rem) { .head { grid-template-columns: minmax(0, 1fr); } fieldset { grid-template-columns: 1fr; } .results li { grid-template-columns: 1fr auto; } .buy { grid-column: 1 / -1; justify-content: space-between; } }
</style>
