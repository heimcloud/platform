<script lang="ts">
	import type { Line } from '#lib/cart.ts';
	import { dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { data, form } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.checkout);
	const sum = (i: 'month' | 'year') => data.lines.filter((l: Line) => l.interval === i).reduce((s: number, l: Line) => s + l.amount, 0);
	const monthly = $derived(sum('month')), yearly = $derived(sum('year'));
	let busy = $state(false);
	const error = $derived.by(() => {
		if (!form?.reason) return '';
		const e = (t.err as Record<string, string | ((d: string) => string)>)[form.reason];
		return typeof e === 'function' ? e(form.detail ?? '') : (e ?? t.err.stripe_failed);
	});
	// Parts of one box are removed together.
	const removable = (sku: string) => !/^(storage|mount|ship)-/.test(sku);
</script>

<svelte:head><title>{t.title} · Heimcloud</title></svelte:head>
<svelte:window onpageshow={() => (busy = false)} />
<div class="wrap page-head"><h1>{t.title}</h1></div>

{#if !data.lines.length}
	<div class="wrap none"><p class="lead">{t.empty}</p><p class="row"><a class="btn" href="/hardware">{t.emptyCta}</a><a class="btn quiet" href="/club">{t.emptyCta2}</a></p></div>
{:else}
	<div class="wrap cols">
		<section aria-label={t.item}>
			<table>
				<thead><tr><th>{t.item}</th><th class="num">{t.price}</th></tr></thead>
				<tbody>
					{#each data.lines as l (l.sku)}
						<tr>
							<td>{l.name[lang]}
								{#if removable(l.sku)}<form method="POST" action="?/remove"><input type="hidden" name="sku" value={l.sku} /><button class="link small muted">{c.common.remove}<span class="visually-hidden"> {l.name[lang]}</span></button></form>{/if}
							</td>
							<td class="num">{l.amount ? chf(l.amount) : c.common.free}{#if l.interval}<small>{data.deferred.includes(l.sku) ? t.firstYear : c.common[l.interval]}</small>{/if}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot><tr><th scope="row">{c.common.today}</th><td class="num">{chf(data.total)}</td></tr></tfoot>
			</table>
			{#if monthly || yearly}<p class="small muted">{t.recur(monthly ? chf(monthly) : '', yearly ? chf(yearly) : '')}</p>{/if}
		</section>
		<form method="POST" action="?/pay" class="panel" onsubmit={() => setTimeout(() => (busy = true))}>
			<h2>{t.you}</h2>
			{#if error}<p class="note bad" role="alert">{error}</p>{/if}
			{#if !data.open}<p class="note warn">{t.err.stripe_missing}</p>{/if}
			<label class="field"><span>{c.common.email}</span><input type="email" name="email" required autocomplete="email" value={form?.email ?? data.email} readonly={!!data.email} /><small>{t.emailHint}</small></label>
			<label class="field"><span>{c.common.name}</span><input name="name" required maxlength="120" autocomplete="name" value={form?.name ?? data.name} />{#if data.ships}<small>{t.addressHint}</small>{/if}</label>
			<label class="check small"><input type="checkbox" name="agree" required /><span>{t.agree} <a href="/legal" target="_blank">{t.agreeLink}</a></span></label>
			{#if data.stripe || data.mode === 'prod'}<button class="btn primary" disabled={busy || !data.stripe}>{busy ? t.paying : t.pay}</button>{/if}
			{#if data.mode === 'dev'}<button class="btn {data.stripe ? '' : 'primary'}" name="simulate" value="1" disabled={busy}>{t.simulate}</button>{/if}
			<p class="small muted">{t.methods}</p>
		</form>
	</div>
{/if}

<style>
	.cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(19rem, 5fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; padding-bottom: clamp(3.5rem, 8vw, 6rem); }
	.none { display: grid; gap: 1.5rem; padding-bottom: 6rem; }
	td form { margin-top: 0.125rem; }
	td small { display: block; color: var(--graphite); font-size: 0.8125rem; }
	tfoot .num { font-size: 1.125rem; }
	section p { margin-top: 1rem; }
	form.panel { display: grid; gap: 1.125rem; }
	h2 { font-size: 1.375rem; }
	input[readonly] { background: var(--paper); }
	@media (max-width: 60rem) { .cols { grid-template-columns: 1fr; } }
</style>
