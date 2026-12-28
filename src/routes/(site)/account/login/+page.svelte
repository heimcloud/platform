<script lang="ts">
	import { enhance } from '$app/forms';
	import { dict } from '#lib/i18n.ts';
	let { data, form } = $props();
	const c = $derived(dict[data.lang]);
	const t = $derived(c.login);
	const sent = $derived(form && 'sent' in form && form.sent);
	const problem = $derived(form && 'problem' in form ? form.problem : undefined);
	const link = $derived(form && 'link' in form ? form.link : undefined);
	let busy = $state(false);
</script>

<svelte:head><title>{t.title} · Heimcloud</title></svelte:head>
<div class="wrap narrow">
	{#if sent}
		<h1>{t.sentTitle}</h1>
		<p class="lead">{t.sent}</p>
		{#if link}<div class="note warn"><strong>{t.dev}</strong><p>{t.devText}</p><p><a class="btn" href={link}>{t.go}</a></p></div>{/if}
		<p class="small"><a href="/account/login" data-sveltekit-reload>{t.again}</a></p>
	{:else}
		<h1>{t.title}</h1>
		<p class="lead">{t.lead}</p>
		<form method="POST" {@attach enhance(() => { busy = true; return async ({ update }) => { await update({ reset: false }); busy = false; }; })}>
			<label class="field"><span>{c.common.email}</span><input type="email" name="email" required autocomplete="email" value={form?.email ?? ''} aria-invalid={!!problem} aria-describedby={problem ? 'problem' : undefined} /></label>
			{#if problem}<p class="note bad" id="problem" role="alert">{t[problem]}</p>{/if}
			<button class="btn primary" disabled={busy}>{t.send}</button>
		</form>
		<p class="small muted">{t.noAccount}</p>
	{/if}
</div>

<style>
	.narrow { display: grid; gap: 1.5rem; padding-block: clamp(3rem, 8vw, 6rem); }
	.narrow > * { max-width: 34rem; }
	form { display: grid; gap: 1rem; justify-items: start; }
	form > * { width: 100%; }
	form .btn { width: auto; }
	.note p { margin-top: 0.5rem; }
</style>
