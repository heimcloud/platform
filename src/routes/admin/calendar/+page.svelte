<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
	const zone = { timeZone: 'Europe/Zurich' } as const;
	const date = new Intl.DateTimeFormat('en-GB', { ...zone, weekday: 'long', day: 'numeric', month: 'long' });
	const time = new Intl.DateTimeFormat('de-CH', { ...zone, hour: '2-digit', minute: '2-digit' });
	const now = Date.now();
	const upcoming = $derived(data.events.filter((e) => Date.parse(e.ends_at) > now));
	const days = $derived([...Map.groupBy(upcoming, (e) => date.format(new Date(e.starts_at)))]);
</script>

<svelte:head><title>Calendar · Heimcloud Admin</title></svelte:head>
<h1>Calendar</h1>
<div aria-live="polite">{#if form?.problem}<p class="note bad msg">{form.problem}</p>{/if}{#if form?.ok}<p class="note good msg">{form.ok}</p>{/if}</div>
<div class="halves">
	<section class="block">
		<h2>Booked jobs</h2>
		{#each days as [d, list] (d)}<div class="day"><h3>{d}</h3><ul>{#each list as e (e.uid)}<li><span class="num">{time.format(new Date(e.starts_at))}–{time.format(new Date(e.ends_at))}</span>{#if e.order_id}<a href="/admin/orders/{e.order_id}">{e.title}</a>{:else}{e.title}{/if}</li>{/each}</ul></div>
		{:else}<p class="empty">Nothing is booked. Paid boxes and received parcels appear here.</p>{/each}
	</section>
	<div>
		<section class="block">
			<h2>Workbench hours</h2>
			<p class="small muted">Jobs are booked only inside these hours and around busy times in your calendar.</p>
			<form method="POST" action="?/hours" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
				<table><tbody>{#each [1, 2, 3, 4, 5, 6, 0] as d (d)}<tr><th scope="row">{DAYS[d]}</th><td><input type="time" name="from_{d}" value={data.hours[d]?.from ?? ''} aria-label="{DAYS[d]} from" /></td><td><input type="time" name="to_{d}" value={data.hours[d]?.to ?? ''} aria-label="{DAYS[d]} to" /></td></tr>{/each}</tbody></table>
				<button class="btn sm">Save hours</button>
			</form>
		</section>
		<section class="block">
			<h2>RustiCal</h2>
			<p class="small muted">{data.rustical.live ? `Jobs go to the calendar "${data.rustical.jobs}" at ${data.rustical.url}.` : data.mode === 'dev' ? 'The sandbox keeps jobs in this app only.' : 'Not connected. Jobs are kept in this app only. Enter the address and login in the Neo settings of this service.'}</p>
			<form method="POST" action="?/test" {@attach enhance()}><button class="btn sm quiet">Test the connection</button></form>
		</section>
	</div>
</div>

<style>
	.msg { margin-top: 1rem; }
	.day { border-top: 1px solid var(--line-strong); padding: 0.75rem 0; } h3 { font-size: 0.9375rem; margin-bottom: 0.35rem; }
	li { display: flex; gap: 1.25rem; font-size: 0.9375rem; padding: 0.2rem 0; } li .num { color: var(--graphite); }
	td { border: 0; padding-block: 0.2rem; } th { border: 0; font-weight: 400; } form .btn { margin-top: 0.75rem; }
</style>
