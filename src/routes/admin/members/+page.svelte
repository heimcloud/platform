<script lang="ts">
	import { day } from '#lib/adminText.ts';
	let { data, form } = $props();
</script>

<svelte:head><title>Members · Heimcloud Admin</title></svelte:head>
<h1>Members</h1>
<form class="find" role="search"><label class="field"><span>Find by name, email or short name</span><input name="q" value={data.q} /></label><button class="btn sm">Search</button></form>
<section class="block">
	{#if data.members.length}
		<div class="table-scroll"><table>
			<thead><tr><th>Member</th><th>Short name</th><th>Services</th><th class="num">Servers</th><th class="num">Since</th></tr></thead>
			<tbody>{#each data.members as m (m.id)}<tr><td><a href="/admin/members/{m.id}">{m.name || m.email}</a>{#if m.name}<br /><span class="muted">{m.email}</span>{/if}</td><td class="mono">{m.slug}</td><td>{m.services ?? '–'}</td><td class="num">{m.machines}</td><td class="num">{day(m.created_at)}</td></tr>{/each}</tbody>
		</table></div>
	{:else}<p class="empty">{data.q ? 'No member matches this search.' : 'No members yet.'}</p>{/if}
</section>
<section class="block">
	<h2>Add a member</h2>
	{#if form?.problem}<p class="note bad" role="alert">{form.problem}</p>{/if}
	<form class="find" method="POST" action="?/create"><label class="field"><span>Email</span><input type="email" name="email" required /></label><label class="field"><span>Name</span><input name="name" /></label><button class="btn sm">Add member</button></form>
</section>

<style>
	.find { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end; margin-top: 1rem; } .find .field { flex: 0 1 20rem; } .find .btn { min-height: 2.375rem; }
</style>
