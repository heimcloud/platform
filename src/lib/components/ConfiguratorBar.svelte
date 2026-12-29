<script lang="ts">
	import BoxThumb from '#lib/components/BoxThumb.svelte';
	import DriveIcon from '#lib/components/DriveIcon.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { CADENCES, cartDomains, priceCart, splitTotals, type Cart } from '#lib/cart.ts';
	import { SERVICE_ORDER, plan, type HardwareId, type Lang, type ServiceId } from '#lib/catalog.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	interface Props {
		cart: Cart;
		lang: Lang;
		page: 'hardware' | 'club';
		/** Id of the form that saves the choice and goes to the checkout. */
		form: string;
		/** Runs before a link leaves the page, so the page can save first. */
		onleave?: () => void;
		onremovebox?: () => void;
	}
	let { cart, lang, page, form, onleave, onremovebox }: Props = $props();
	const SHORT: Record<HardwareId, string> = { zimablade8: 'ZimaBlade 8 GB', zimablade16: 'ZimaBlade 16 GB', minipc: 'Mini-PC' };
	const c = $derived(dict[lang]);
	const t = $derived(c.bar);
	const lines = $derived(priceCart(cart).lines);
	const totals = $derived(splitTotals(lines));
	const due = $derived(CADENCES.filter((k) => totals[k]));
	const names = $derived(cartDomains(cart));
	const hw = $derived(cart.hardware);
	const picked = $derived(new Map(cart.plans.map((p) => [plan(p).service, plan(p)])));
	const hardware = $derived(page === 'hardware' ? '' : '/hardware');
	const club = $derived(page === 'club' ? '' : '/club');
	const about = (s: ServiceId) => {
		const p = picked.get(s);
		return `${c.club.s[s].t}: ${p ? `${t.chosen}, ${chf(p.price)} ${c.cad.unit[p.interval]}` : c.club.none}`;
	};
</script>

<section class="cfg no-print" aria-label={t.label}>
	<div class="wrap inner">
		<div class="build">
			<div class="slot box">
				<a href="{hardware}#box" onclick={onleave} title={hw ? t.change : t.ownHint}>
					{#if hw}<BoxThumb id={hw.base} size="2.75rem" /><span class="text"><strong>{SHORT[hw.base]}</strong><small>{hw.storage === 'own' ? t.withoutNeo : 'Neo'}</small></span>
					{:else}<span class="neo"><img src="/images/neo-logo.svg" alt="" width="26" height="26" /></span><span class="text"><strong>{cart.flash ? t.mailIn : t.own}</strong><small>{cart.flash ? t.mailInHint : `+ ${t.ownHint}`}</small></span>{/if}
				</a>
				{#if hw && onremovebox}<button type="button" class="drop" onclick={onremovebox} aria-label={t.removeBox} title={t.removeBox}><Icon name="close" size={14} /></button>{/if}
			</div>
			{#if hw}
				<a class="slot disk" href="{hardware}#storage" onclick={onleave} title={hw.storage2 ? `${t.disk[hw.storage]} + ${t.disk[hw.storage2]}` : c.hw.storage}><DriveIcon id={hw.storage} /><span class="text"><strong>{t.disk[hw.storage]}</strong>{#if hw.storage2}<small>+ {t.disk[hw.storage2]}</small>{/if}</span></a>
			{/if}
			<a class={['slot', 'domain', { off: !names.length }]} href="{club}#domains" onclick={onleave} title={names.join(', ') || t.noDomain}>
				<Icon name="globe" size={22} /><span class="text"><strong>{names[0] ?? t.noDomain}</strong></span>
				{#if names.length > 1}<span class="more">+{names.length - 1}</span>{/if}
			</a>
			<ul>
				{#each SERVICE_ORDER as s (s)}
					{const p = $derived(picked.get(s))}
					<li>
						<a class={['chip', { on: p }]} href="{club}#{s}" onclick={onleave} title={about(s)}>
							<span class="pic"><Icon name={s} size={20} />{#if p}<span class={['cad', p.interval]}>{c.cad.short[p.interval]}</span>{/if}</span>
							<span class="name" aria-hidden="true">{t.s[s]}</span><span class="visually-hidden">{about(s)}</span>
							{#if p}<span class="tick"><Icon name="check" size={10} /></span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		</div>
		<div class="pay">
			<dl>
				{#each due as k (k)}<div class={k}><dt>{c.cad.tag[k]}</dt><dd class="num">{chf(totals[k])}{c.cad.unitShort[k]}</dd></div>
				{:else}<div class="nothing">{t.nothing}</div>{/each}
			</dl>
			<button class="btn primary" {form} name="to" value="checkout" disabled={!lines.length} title={lines.length ? undefined : t.nothingHint}>{t.checkout}<Icon name="arrow" /></button>
		</div>
	</div>
</section>

<style>
	.cfg { position: sticky; top: 0; z-index: 40; background: rgba(248, 247, 244, 0.96); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
	.inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: var(--bar); }
	/* Scrolls instead of running into the totals. The padding keeps the ticks visible. */
	.build { display: flex; align-items: center; gap: 0.375rem; min-width: 0; padding: 0.5rem 0.4rem 0.5rem 0; overflow-x: auto; scrollbar-width: none; }
	a { text-decoration: none; }
	.slot { display: flex; align-items: center; gap: 0.625rem; height: 3.25rem; flex: none; font-size: 0.8125rem; line-height: 1.25; }
	.slot + .slot { padding-left: 0.875rem; margin-left: 0.375rem; border-left: 1px solid var(--line); }
	.box a { display: flex; align-items: center; gap: 0.625rem; }
	.text { display: grid; white-space: nowrap; }
	.text strong { font-weight: 600; }
	.text small { color: var(--graphite); font-size: 0.75rem; }
	a:hover strong { text-decoration: underline; text-decoration-color: var(--red); text-underline-offset: 0.2em; }
	.neo { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; background: #fff; border: 1px solid var(--line); border-radius: 3px; flex: none; }
	.drop { display: grid; place-items: center; width: 1.75rem; height: 2.75rem; margin-left: -0.375rem; padding: 0; border: 0; background: none; color: var(--graphite); cursor: pointer; }
	.drop:hover { color: var(--red); }
	.disk { gap: 0.5rem; }
	.disk :global(svg) { width: 2.75rem; height: auto; }
	.domain { gap: 0.5rem; }
	.domain :global(svg) { flex: none; }
	.domain strong { overflow: hidden; text-overflow: ellipsis; max-width: 8.5rem; }
	.domain.off { color: var(--graphite); }
	.domain.off .text { border: 1px dashed var(--line-strong); border-radius: 3px; padding: 0.375rem 0.5rem; }
	.domain.off strong { font-weight: 450; }
	.more { padding: 0.125rem 0.3125rem; border-radius: 3px; background: var(--ink); color: var(--paper); font: 600 0.6875rem/1.2 var(--mono); }
	ul { display: flex; gap: 0.25rem; flex: none; padding-left: 0.875rem; margin-left: 0.375rem; border-left: 1px solid var(--line); }
	.chip { position: relative; display: grid; justify-items: center; align-content: center; gap: 0.1875rem; width: 3.5rem; height: 3.25rem; border: 1px solid var(--line); border-radius: 3px; color: #646a73; transition: background 0.2s var(--ease), border-color 0.2s var(--ease), color 0.2s var(--ease); }
	.chip:hover { border-color: var(--graphite); }
	.chip.on { background: var(--surface); border-color: var(--ink); color: var(--ink); }
	.pic { display: flex; align-items: center; gap: 0.1875rem; height: 1.25rem; }
	.name { font-size: 0.6875rem; font-weight: 500; line-height: 1; }
	.on .name { font-weight: 600; }
	.cad { padding: 0.125rem 0.1875rem; border-radius: 2px; font: 650 0.625rem/1 var(--sans); }
	.cad.month { background: var(--slate-tint); color: var(--slate); }
	.cad.year { background: var(--amber-tint); color: var(--amber-ink); }
	.tick { position: absolute; top: -0.375rem; right: -0.375rem; display: grid; place-items: center; width: 1rem; height: 1rem; border-radius: 50%; background: var(--pine); color: #fff; }
	.tick :global(path) { stroke-width: 2.5; }
	.pay { display: flex; align-items: center; gap: 1rem; flex: none; }
	dl { margin: 0; display: grid; gap: 0.125rem; min-width: 12.25rem; font-size: 0.75rem; line-height: 1.3; }
	dl div { display: flex; justify-content: space-between; gap: 0.5rem; }
	dt { color: var(--graphite); }
	.month dt { color: var(--slate); }
	.year dt { color: var(--amber-ink); }
	dd { margin: 0; font-size: 0.75rem; font-weight: 600; }
	.nothing { color: var(--graphite); justify-content: flex-end; }
	.btn { white-space: nowrap; }
	@media (max-width: 79.99rem) and (min-width: 64rem) {
		.wrap { padding-inline: 1rem; }
		.inner { gap: 0.5rem; }
		.box a, .slot { gap: 0.375rem; }
		.slot + .slot, ul { padding-left: 0.375rem; margin-left: 0; }
		.chip { width: 2.875rem; }
		.name { font-size: 0.625rem; }
		.domain strong { max-width: 5rem; }
		.disk :global(svg) { width: 2.25rem; }
		.pay { gap: 0.625rem; }
		dl { min-width: 10.5rem; }
		.btn { padding-inline: 0.75rem; }
		.btn :global(svg) { display: none; }
	}
	/* Two rows: the choice scrolls sideways, the totals and the button stay in view. */
	@media (max-width: 63.99rem) {
		.inner { flex-direction: column; align-items: stretch; justify-content: center; gap: 0.25rem; }
		.build { margin-inline: calc(-1 * var(--gutter)); padding: 0.5rem var(--gutter) 0.125rem; }
		.pay { justify-content: space-between; height: 3.25rem; }
		dl { min-width: 12.5rem; }
		.nothing { justify-content: flex-start; }
	}
</style>
