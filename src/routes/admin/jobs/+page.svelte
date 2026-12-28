<script lang="ts">
	import { enhance } from '$app/forms';
	import { JOB, when } from '#lib/adminText.ts';
	let { data, form } = $props();
	const FIELDS: Record<string, [string, string, string][]> = {
		'domain.register': [['expires_at', 'Paid until', 'date']], 'domain.renew': [['expires_at', 'Paid until', 'date']],
		'backup.provision': [['host', 'Host', 'text'], ['username', 'Username', 'text']],
		'mail.provision': [['password', 'Mailbox password', 'text'], ['imap_host', 'IMAP server', 'text'], ['imap_port', 'IMAP port (993)', 'text'], ['smtp_host', 'SMTP server', 'text'], ['smtp_port', 'SMTP port (465)', 'text']]
	};
	const optional = (n: string) => n.endsWith('_port');
	const by = (j: { payload: string }) => { const p = JSON.parse(j.payload); return p.domain ?? p.order ?? ''; };
</script>

<svelte:head><title>Jobs · Heimcloud Admin</title></svelte:head>
<h1>Jobs</h1>
<p class="muted intro">Heimcloud does most steps by itself. A step that needs a person waits here with the reason.</p>
<section class="block">
	<h2>Waiting for you</h2>
	{#each data.open as j (j.id)}
		<article id="job-{j.id}">
			<div class="row between"><strong>{JOB[j.kind] ?? j.kind} <span class="mono muted">{by(j)}</span></strong><span class="tag {j.status === 'failed' ? 'bad' : 'warn'}">{j.status === 'failed' ? `Failed ${j.attempts} times` : 'By hand'}</span></div>
			<p>{j.message}</p>
			{#if form?.id === j.id}<p class="note bad" role="alert">{form.problem}</p>{/if}
			<p class="small muted">{#if j.email}<a href="/admin/members/{j.member_id}">{j.email}</a>, {/if}{when(j.updated_at)}</p>
			<div class="row acts">
				{#if j.kind !== 'vpn.provision'}
					<form method="POST" action="?/complete" {@attach enhance()}>
						<input type="hidden" name="id" value={j.id} />
						{#each FIELDS[j.kind] ?? [] as [n, l, type] (n)}<label class="field"><span>{l}</span><input name={n} {type} required={!optional(n)} /></label>{/each}
						{#if j.kind === 'mail.provision'}<label class="field dns"><span>DNS records, one per line</span><textarea name="dns" placeholder={'MX @ 10 mx.example.com\nTXT @ v=spf1 include:example.com -all'}></textarea></label>{/if}
						<button class="btn sm">Done by hand</button>
					</form>
				{/if}
				{#if j.kind !== 'admin.note'}<form method="POST" action="?/retry" {@attach enhance()}><input type="hidden" name="id" value={j.id} /><button class="btn sm quiet">Try again</button></form>{/if}
				{#if j.status === 'failed'}<form method="POST" action="?/dismiss" {@attach enhance()}><input type="hidden" name="id" value={j.id} /><button class="link small">Dismiss</button></form>{/if}
			</div>
		</article>
	{:else}<p class="empty">Nothing waits for you.</p>{/each}
</section>
{#each [['Queued', data.queued], ['Done', data.done]] as const as [title, list] (title)}
	{#if list.length}<section class="block"><h2>{title}</h2><div class="table-scroll"><table><tbody>{#each list as j (j.id)}<tr><td>{JOB[j.kind] ?? j.kind}</td><td class="mono">{by(j)}</td><td>{j.email ?? ''}</td><td class="muted">{j.message ?? ''}</td><td class="num">{when(title === 'Queued' ? j.run_after : j.updated_at)}</td></tr>{/each}</tbody></table></div></section>{/if}
{/each}

<style>
	.intro { margin-top: 0.5rem; }
	article { border-top: 1px solid var(--line-strong); padding: 1rem 0; display: grid; gap: 0.6rem; scroll-margin-top: 1rem; }
	article:target { background: var(--amber-tint); }
	article p { margin: 0; white-space: pre-line; }
	.acts, .acts form { align-items: end; } .acts form { display: flex; flex-wrap: wrap; gap: 0.75rem; }
	.dns { flex: 1 1 100%; }
</style>
