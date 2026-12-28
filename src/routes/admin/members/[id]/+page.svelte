<script lang="ts">
	import { enhance } from '$app/forms';
	import Copy from '#lib/components/Copy.svelte';
	import { STATUS, day, when } from '#lib/adminText.ts';
	import { chf } from '#lib/money.ts';
	let { data, form } = $props();
	const m = $derived(data.member);
	const r = $derived((form ?? {}) as { problem?: string; ok?: string; token?: string; snippet?: string; manifest?: { id: string; json: string } });
	const free = $derived(data.plans.filter((p) => !data.services.some((s) => s.service === p.service)));
	const has = (s: string) => data.services.some((x) => x.service === s);
	const sure = (text: string) => ({ cancel }: { cancel: () => void }) => { if (!confirm(text)) cancel(); };
	const keep = () => async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => update({ reset: false });
</script>

<svelte:head><title>{m.name || m.email} · Heimcloud Admin</title></svelte:head>
<p class="small"><a href="/admin/members">Members</a></p>
<div class="row between"><h1>{m.name || m.email}</h1><span class="mono">{m.slug}</span></div>
<div aria-live="polite">{#if r.problem}<p class="note bad msg">{r.problem}</p>{/if}{#if r.ok}<p class="note good msg">{r.ok}</p>{/if}</div>

<div class="halves">
	<section class="block">
		<h2>Details</h2>
		<form method="POST" action="?/save" class="stack" {@attach enhance(keep)}>
			<div class="fields">
				<label class="field"><span>Email</span><input type="email" name="email" required value={m.email} /></label>
				<label class="field"><span>Name</span><input name="name" value={m.name} /></label>
				<label class="field"><span>Language</span><select name="lang" value={m.lang}><option value="de">Deutsch</option><option value="en">English</option></select></label>
			</div>
			<label class="field"><span>Notes</span><textarea name="notes">{m.notes}</textarea></label>
			<div><button class="btn sm">Save member</button></div>
		</form>
	</section>
	<section class="block">
		<h2>Services</h2>
		{#if data.services.length}<table><tbody>{#each data.services as s (s.id)}
			<tr><td>{data.plans.find((p) => p.id === s.plan)?.name}</td><td class="num">{s.source === 'manual' ? 'free' : `${chf(s.price)} / ${s.interval}`}</td><td>{s.status === 'cancelling' ? 'ends' : s.status === 'past_due' ? 'payment due,' : 'until'} {day(s.period_end)}</td>
				<td><div class="row acts">
					{#if s.status !== 'cancelling'}<form method="POST" action="?/cancel" {@attach enhance()}><input type="hidden" name="id" value={s.id} /><button class="link">End with period</button></form>{/if}
					{#if !s.stripe_subscription_id}<form method="POST" action="?/end" {@attach enhance(sure('End this service now? The member loses it at once.'))}><input type="hidden" name="id" value={s.id} /><button class="link">End now</button></form>{/if}
				</div></td></tr>
		{/each}</tbody></table>{:else}<p class="empty">No services.</p>{/if}
		{#if free.length}<form method="POST" action="?/grant" class="line" {@attach enhance()}><label class="field"><span>Switch on without payment</span><select name="plan">{#each free as p (p.id)}<option value={p.id}>{p.name}</option>{/each}</select></label><button class="btn sm">Switch on</button></form>{/if}
	</section>
</div>

<section class="block">
	<h2>Neo servers</h2>
	{#each data.machines as x (x.id)}
		<article>
			<div class="row between"><strong>{x.label} <span class="muted mono">{x.hostname}</span></strong><span class="tag {x.online ? 'good' : 'bad'}">{x.online ? 'Connected' : x.last ? `Silent since ${when(x.last)}` : 'Never reported'}</span></div>
			<p class="small muted">{x.fingerprint}<br />Neo {x.version || '–'}{x.isPublic ? ', public server' : ''}{x.vpn ? `, VPN ${x.vpn.device} ${x.vpn.ip} port ${x.vpn.port}` : ''}, config {x.applied === x.hash ? 'up to date' : x.applied ? 'waiting to be applied' : 'not applied yet'}</p>
			{#if x.error}<p class="note bad mono">{x.error}</p>{/if}
			<div class="row small">
				<form method="POST" action="?/manifest" {@attach enhance()}><input type="hidden" name="id" value={x.id} /><button class="btn sm quiet">Show Agent Config JSON</button></form>
				<form method="POST" action="?/revoke" {@attach enhance(sure('Disconnect this server?'))}><input type="hidden" name="id" value={x.id} /><button class="link">Disconnect</button></form>
			</div>
			{#if r.manifest?.id === x.id}<p class="small muted">This is exactly what the server receives, with real secrets.</p><pre>{r.manifest.json}</pre>{/if}
		</article>
	{:else}<p class="empty">No server connected.</p>{/each}
	{#if r.token}<div class="copy"><code>{r.token}</code><Copy text={r.token} label="Copy" done="Copied" /></div><p class="small muted">Valid for 24 hours, works once, shown only now.</p>{/if}
	<form method="POST" action="?/pair" class="line" {@attach enhance()}><label class="field"><span>Name of a new server</span><input name="label" placeholder="Home NAS" /></label><button class="btn sm">Create pairing token</button>{#if data.mode === 'dev'}<button class="btn sm quiet" formaction="?/fake">Enrol a simulated server</button>{/if}</form>
</section>

<div class="halves">
	<section class="block">
		<h2>AirVPN account</h2>
		{#if !has('vpn')}<p class="muted">This member has no AirVPN service.</p>{:else}
			<form method="POST" action="?/vpn" class="stack" autocomplete="off" {@attach enhance(keep)}>
				<div class="fields">
					<label class="field"><span>Username</span><input name="username" required value={data.vpn?.username ?? ''} /></label>
					<label class="field"><span>Password</span><input name="password" type="password" autocomplete="new-password" required={!data.vpn} placeholder={data.vpn ? 'unchanged' : ''} /></label>
					<label class="field"><span>API key</span><input name="api_key" type="password" autocomplete="off" required={!data.vpn?.hasKey} placeholder={data.vpn?.hasKey ? 'unchanged' : ''} /></label>
					<label class="field"><span>Paid until</span><input name="expires" type="date" value={data.vpn?.expires ?? ''} /></label>
				</div>
				<table class="slots"><thead><tr><th>Device name on airvpn.org</th><th>Forwarded port</th></tr></thead><tbody>
					{#each Array.from({ length: data.slots }, (_, i) => i) as i (i)}<tr><td><input name="device_{i}" value={data.vpn?.devices[i] ?? ''} aria-label="Device {i + 1}" placeholder="neo-{i + 1}" /></td><td><input name="port_{i}" inputmode="numeric" value={data.vpn?.ports[i] ?? ''} aria-label="Port {i + 1}" /></td></tr>{/each}
				</tbody></table>
				<p class="small muted">Only devices with a port are saved.</p>
				<div><button class="btn sm">Save and set up servers</button></div>
			</form>
			{#if data.machines.length}
				<details><summary>Paste a WireGuard config by hand</summary>
					<form method="POST" action="?/conf" class="stack gap" {@attach enhance()}>
						<div class="fields"><label class="field"><span>Server</span><select name="id">{#each data.machines as x (x.id)}<option value={x.id}>{x.label}</option>{/each}</select></label><label class="field"><span>Forwarded port</span><input name="port" inputmode="numeric" required /></label></div>
						<label class="field"><span>Content of the .conf file</span><textarea name="conf" required spellcheck="false"></textarea></label>
						<div><button class="btn sm">Save config</button></div>
					</form>
				</details>
			{/if}
		{/if}
	</section>
	<section class="block">
		<h2>Tunnel, domains, mail</h2>
		<table><tbody>
			<tr><th scope="row">Tunnel</th><td>{data.tunnel ? `${data.tunnel.name}, ${data.tunnel.status}` : '–'}</td></tr>
			{#each data.domains as d (d.id)}<tr><th scope="row" class="mono">{d.name}</th><td>{d.kind}, {d.status}{d.is_primary ? ', main domain' : ''}{d.expires_at ? `, paid until ${day(d.expires_at)}` : ''}</td></tr>{/each}
			<tr><th scope="row">Mailbox</th><td>{data.mailbox ?? '–'}</td></tr>
		</tbody></table>
		{#if data.tunnel}
			{#if r.snippet}<p class="small muted">Add this to settings.toml on every edge server.</p><pre>{r.snippet}</pre><div><Copy text={r.snippet} label="Copy" done="Copied" /></div>
			{:else}<form method="POST" action="?/tunnel" {@attach enhance()}><button class="btn sm quiet">Show edge settings</button></form>{/if}
		{/if}
		<h2>Orders</h2>
		{#if data.orders.length}<table><tbody>{#each data.orders as o (o.id)}<tr><td class="mono"><a href="/admin/orders/{o.id}">{o.id}</a></td><td>{STATUS[o.status]}</td><td class="num">{chf(o.total)}</td></tr>{/each}</tbody></table>{:else}<p class="empty">No orders.</p>{/if}
	</section>
</div>

<style>
	.msg { margin-top: 1rem; }
	.acts { gap: 0.25rem 1rem; justify-content: flex-end; }
	.line { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end; } .line .field { flex: 0 1 20rem; } .line .btn { min-height: 2.375rem; }
	article { display: grid; gap: 0.6rem; padding: 0.9rem 0; border-top: 1px solid var(--line-strong); }
	article .muted { overflow-wrap: anywhere; }
	.slots td { padding-right: 0.75rem; border: 0; padding-block: 0.2rem; }
	.gap { margin-top: 1rem; }
	pre { max-height: 32rem; overflow: auto; }
	.copy { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--surface); padding: 0.375rem 0.375rem 0.375rem 0.75rem; }
	.copy code { overflow-wrap: anywhere; }
</style>
