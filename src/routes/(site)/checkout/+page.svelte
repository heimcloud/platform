<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Summary from '#lib/components/Summary.svelte';
	import { dict } from '#lib/i18n.ts';
	let { data, form } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.checkout);
	let busy = $state(false);
	const error = $derived.by(() => {
		if (!form?.reason) return '';
		const e = (t.err as Record<string, string | ((d: string) => string)>)[form.reason];
		return typeof e === 'function' ? e(form.detail ?? '') : (e ?? t.err.stripe_failed);
	});
	// Parts of one box are removed together.
	const removable = (sku: string) => !/^(storage2?|ship)-/.test(sku);
</script>

<Seo title="{t.title} · Heimcloud" description={c.home.lead} siteUrl={data.siteUrl} {lang} mode={data.mode} noindex />
<svelte:window onpageshow={() => (busy = false)} />
<div class="wrap page-head"><h1>{t.title}</h1></div>

{#if !data.lines.length}
	<div class="wrap none"><p class="lead">{t.empty}</p><p class="row"><a class="btn" href="/hardware">{t.emptyCta}</a><a class="btn quiet" href="/club">{t.emptyCta2}</a></p></div>
{:else}
	<div class="wrap cols">
		<section aria-label={t.item}>
			<Summary lines={data.lines} {lang} existingDomain={data.existingDomain}>
				{#snippet action({ sku, name })}
					{#if removable(sku)}<form method="POST" action="?/remove"><input type="hidden" name="sku" value={sku} /><button class="link small muted">{c.common.remove}<span class="visually-hidden"> {name}</span></button></form>{/if}
				{/snippet}
			</Summary>
			{#if data.mixed}<p class="small muted">{t.mixed}</p>{/if}
			<p class="small row"><a href="/hardware">{data.kit ? t.editBox : t.addBox}</a><a href="/club#domains">{t.editClub}</a></p>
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
	section form { margin-top: 0.125rem; }
	section > p { margin-top: 1rem; }
	section > .row { gap: 0.5rem 1.5rem; }
	form.panel { display: grid; gap: 1.125rem; }
	h2 { font-size: 1.375rem; }
	input[readonly] { background: var(--paper); }
	@media (max-width: 60rem) { .cols { grid-template-columns: 1fr; } }
</style>
