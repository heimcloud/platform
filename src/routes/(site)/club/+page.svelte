<script lang="ts">
	import { invalidate } from '$app/navigation';
	import CadenceTag from '#lib/components/CadenceTag.svelte';
	import ConfiguratorBar from '#lib/components/ConfiguratorBar.svelte';
	import Credit from '#lib/components/Credit.svelte';
	import DomainChooser from '#lib/components/DomainChooser.svelte';
	import Reasons from '#lib/components/Reasons.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Shot from '#lib/components/Shot.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { cartDomains, priceCart, type Cart } from '#lib/cart.ts';
	import { patchCart } from '#lib/cartCookie.ts';
	import { PLANS, SERVICE_ORDER, plan, type PlanId, type ServiceId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	import { breadcrumbsSchema, clubSchema } from '#lib/seo.ts';
	let { data } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.club);
	const saved = () => data.cart;
	const picks = $state<Record<ServiceId, string>>(Object.fromEntries(SERVICE_ORDER.map((s) => [s, saved().plans.find((p: PlanId) => plan(p).service === s) ?? ''])) as Record<ServiceId, string>);
	let hardware = $state.raw(saved().hardware);
	let domains = $state.raw<string[]>(saved().domains);
	let existingDomain = $state<string | undefined>(saved().existingDomain);
	const plansFor = (s: ServiceId) => (Object.keys(PLANS) as PlanId[]).filter((p) => plan(p).service === s);
	const cart = $derived<Cart>({ ...data.cart, hardware, plans: SERVICE_ORDER.map((s) => picks[s]).filter(Boolean) as PlanId[], domains, existingDomain });
	const lines = $derived(priceCart(cart).lines);
	const names = $derived(cartDomains(cart));
	// Saved after every change, so no way out of this page loses a choice.
	$effect(() => {
		if (patchCart({ hardware, plans: cart.plans, domains, existingDomain })) void invalidate('app:cart');
	});
</script>

<Seo
	title="{t.title} · Heimcloud"
	description={t.lead}
	siteUrl={data.siteUrl}
	{lang}
	mode={data.mode}
	schema={[clubSchema(data.siteUrl, lang), breadcrumbsSchema(data.siteUrl, [{ name: 'Heimcloud', path: '/' }, { name: c.nav.club, path: '/club' }])]}
/>
<ConfiguratorBar {cart} {lang} page="club" form="club" onremovebox={() => (hardware = undefined)} />
<div class="wrap page-head head"><img src="/images/heimcloud-logo.svg" alt="" width="128" height="128" /><div><h1>{t.title}</h1><p class="lead">{t.lead}</p><p class="row"><a class="btn quiet" href="#domains">{t.choose}</a><a href="#verein">{c.home.whyMore}</a></p></div></div>


<div class="wrap cols">
	<div>
		<section class="step domains below-bar" id="domains" aria-labelledby="dom">
			<div class="about"><h2 id="dom"><span class="n">1</span>{t.domTitle}</h2><p>{t.domIntro}</p></div>
			<DomainChooser {lang} bind:domains bind:existing={existingDomain} />
		</section>
		<form method="POST" action="/club" id="club">
			{#each domains as d (d)}<input type="hidden" name="domain" value={d} />{/each}
			{#if existingDomain}<input type="hidden" name="existing" value={existingDomain} />{/if}
			{#each SERVICE_ORDER as s, i (s)}
				<fieldset id={s} class="step below-bar">
					<legend class="visually-hidden">{t.s[s].t}</legend>
					<div class="about">
						<h2><span class="n">{i + 2}</span>{t.s[s].t}</h2>
						<p>{t.s[s].d}</p>
						<p class="small muted">{t.s[s].f}{#if s === 'vpn'}{' '}<a href="https://airvpn.org/client/">airvpn.org/client</a>{/if}</p>
						{#if s === 'backup'}<p class="note good small">{t.backupPeerTip}</p>{/if}
						{#if picks[s] && (s === 'streamproxy' || s === 'mail')}
							{#if names.length}<p class="small">{t.usesDomain} <strong class="mono">{names.join(', ')}</strong></p>
							{:else}<p class="small need">{t.needsDomain} <a href="#domains">{t.pickDomain}</a></p>{/if}
						{/if}
					</div>
					<div class="choices">
						{#each plansFor(s) as p (p)}
							<label class="choice"><input type="radio" name="plan_{s}" value={p} bind:group={picks[s]} /><span>{t.planLabel[p]}</span><span class="price"><span class="num">{chf(plan(p).price)}</span><CadenceTag kind={plan(p).interval} {lang} /></span></label>
						{/each}
						<label class="choice none"><input type="radio" name="plan_{s}" value="" bind:group={picks[s]} /><span>{t.none}</span><span></span></label>
					</div>
				</fieldset>
			{/each}
		</form>
	</div>

	<aside class="panel">
		<h2>{t.summary}</h2>
		{#if lines.length || existingDomain}
			<Summary {lines} {lang} {existingDomain} />
		{:else}<p class="muted">{t.nothing}</p>{/if}
		<button class="btn primary" form="club" disabled={!lines.length}>{c.common.continue}</button>
		<p class="small"><a href="/hardware">{hardware ? t.changeBox : t.addBox}</a></p>
	</aside>
</div>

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
	.cols { display: grid; grid-template-columns: minmax(0, 8fr) minmax(19rem, 4fr); align-items: start; gap: 0 clamp(2rem, 5vw, 4.5rem); padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.step { display: grid; grid-template-columns: minmax(0, 1fr) minmax(20rem, 1.1fr); gap: 1.25rem 2.5rem; padding: 2.25rem 0; border-top: 1px solid var(--ink); }
	.about { display: grid; gap: 0.75rem; align-content: start; }
	.about h2 { font-size: 1.5rem; }
	.domains { grid-template-columns: minmax(0, 1fr); }
	.n { display: inline-block; min-width: 1.75rem; color: var(--graphite); font-weight: 400; font-variant-numeric: tabular-nums; }
	.about .need { color: var(--amber-ink); }
	.about p { font-size: 0.9375rem; line-height: 1.55; margin: 0; }
	.about .small { font-size: 0.875rem; }
	.about strong { overflow-wrap: anywhere; }
	.choices { align-self: start; border-top-color: var(--line); }
	.price { display: flex; align-items: center; gap: 0.5rem; }
	.price .num { padding: 0; }
	.none { color: var(--graphite); }
	aside { position: sticky; top: calc(var(--bar) + 1.5rem); max-height: calc(100dvh - var(--bar) - 3rem); overflow-y: auto; scrollbar-width: thin; display: grid; gap: 1rem; }
	aside h2 { font-size: 1.25rem; }
	@media (max-width: 64rem) { .cols { grid-template-columns: minmax(0, 1fr); } aside { position: static; max-height: none; margin-top: 2.5rem; } }
	@media (max-width: 60rem) { .inner { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 45rem) { .head { grid-template-columns: minmax(0, 1fr); } .step { grid-template-columns: minmax(0, 1fr); } }
</style>
