<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import Copy from '#lib/components/Copy.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { dateText, dateTimeText, dict } from '#lib/i18n.ts';
	import { chf } from '#lib/money.ts';
	let { data, form } = $props();
	const lang = $derived(data.lang);
	const c = $derived(dict[lang]);
	const t = $derived(c.acc);
	type Result = { pair?: { label: string; token: string }; vpnLogin?: { user: string; password: string }; mailLogin?: { user: string; password: string; imap: string; smtp: string }; section?: string; problem?: string };
	const r = $derived((form ?? {}) as Result);
	const problem = (section: string) => (r.section === section ? r.problem : undefined);
	let adding = $state(false);
	let hidden = $state(false);
	const live = $derived(data.domains.filter((d) => d.status === 'active'));
	const sure = (text: string) => ({ cancel }: { cancel: () => void }) => { if (!confirm(text)) cancel(); };
	const keep = () => async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => { hidden = false; await update(); };
	const link = 'github:heimcloud/club';
	const gb = (n: number) => (n >= 1000 ? `${n / 1000} TB` : `${n} GB`);
	// A new server or a finished setup should show up without a reload.
	$effect(() => {
		const timer = setInterval(() => { if (!document.hidden) void refreshAll(); }, 30000);
		return () => clearInterval(timer);
	});
</script>

{#snippet fact(label: string, value: string)}<div><dt>{label}</dt><dd>{value}</dd></div>{/snippet}

<svelte:head><title>{t.title} · Heimcloud</title></svelte:head>
<div class="wrap page-head head">
	<div><h1>{t.title}</h1><p class="muted">{data.member.name ? `${data.member.name}, ` : ''}{data.member.email}</p></div>
	<form method="POST" action="?/logout"><button class="btn sm quiet">{t.out}</button></form>
</div>

<div class="wrap">
	<section id="servers">
		<div class="side"><h2>{t.servers}</h2>{#if !adding && !r.pair}<button class="btn sm" onclick={() => (adding = true)}><Icon name="plus" size={16} />{t.add}</button>{/if}</div>
		<div class="content">
			{#if r.pair}
				{const p = $derived(r.pair)}
				<div class="panel pair">
					<h3>{t.pairTitle(p.label)}</h3>
					<p class="muted">{t.pairOnce}</p>
					<ol>
						<li><p>{t.pairSteps[0]}</p><div class="copy"><code>{link}</code><Copy text={link} label={c.common.copy} done={c.common.copied} /></div></li>
						<li><p>{t.pairSteps[1]}</p><div class="copy"><code>{data.siteUrl}</code><Copy text={data.siteUrl} label={c.common.copy} done={c.common.copied} /></div><div class="copy"><code>{p.token}</code><Copy text={p.token} label={c.common.copy} done={c.common.copied} /></div></li>
						<li><p>{t.pairSteps[2]}</p></li>
					</ol>
				</div>
			{:else if adding}
				<form class="panel inline" method="POST" action="?/pair" {@attach enhance(keep)}>
					<label class="field"><span>{t.addLabel}</span><input name="label" required maxlength="60" placeholder={t.addPh} /></label>
					<button class="btn primary">{t.create}</button>
				</form>
			{/if}
			{#if !data.machines.length && !r.pair}<p class="empty">{t.noServers}</p>{/if}
			{#each data.machines as m (m.id)}
				<article class="machine">
					<div class="row between">
						<h3>{m.label}</h3>
						<span class="tag {m.online ? 'good' : m.last ? 'bad' : 'warn'}">{m.online ? t.online : m.last ? t.offline : t.never}</span>
					</div>
					<dl>
						{@render fact('Hostname', m.hostname)}
						{@render fact(t.version, m.version || '–')}
						{@render fact(t.last, m.last ? dateTimeText(m.last, lang) : '–')}
						<div><dt>{t.hash}</dt><dd title={m.applied ?? ''}>{m.applied ? m.applied.slice(0, 12) : '–'}{#if m.applied}<span class="sync">{m.applied === m.manifest.hash ? t.inSync : ''}</span>{/if}</dd></div>
						<div class="full"><dt>{t.key}</dt><dd>{m.fingerprint}</dd></div>
					</dl>
					{#if m.applied && m.applied !== m.manifest.hash}<p class="small tag warn">{t.outSync}</p>{/if}
					{#if m.error}<p class="note bad">{t.err}: <span class="mono">{m.error}</span></p>{/if}
					<details>
						<summary>{t.inspect}</summary>
						<p class="small muted">{t.inspectHint}</p>
						{#each m.manifest.services as s (s.name)}
							<div class="svc">
								<div class="row between"><strong class="mono">{s.name}</strong><span class="tag {s.enabled ? 'good' : ''}">{s.enabled ? c.common.yes : (t.reason[s.reason ?? 'off'] ?? s.reason)}</span></div>
								{#if s.rows.length}<table><tbody>{#each s.rows as row (row.path)}<tr><td class="mono">{row.path}</td><td class={['mono val', { muted: row.secret }]}>{row.value}</td></tr>{/each}</tbody></table>{/if}
							</div>
						{/each}
					</details>
					<div class="row small foot">
						{#if data.machines.length > 1}
							{#if m.isPublic}<span class="tag good" title={t.publicHint}>{t.isPublic}</span>
							{:else}<form method="POST" action="?/public" {@attach enhance()}><input type="hidden" name="id" value={m.id} /><button class="link" title={t.publicHint}>{t.makePublic}</button></form>{/if}
						{/if}
						<form method="POST" action="?/revoke" {@attach enhance(sure(t.revokeSure))}><input type="hidden" name="id" value={m.id} /><button class="link muted">{t.revoke}</button></form>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<section id="services">
		<div class="side"><h2>{t.services}</h2><a class="small" href="/club">{t.book}</a></div>
		<div class="content">
			{#if problem('services')}<p class="note bad" role="alert">{t.portalFail}</p>{/if}
			{#if data.services.length}
				<p class="note good small">{t.memberActive}</p>
				<table class="subs"><tbody>
					{#each data.services as s (s.id)}
						<tr>
							<th scope="row">{c.club.s[s.service].t}<span class="muted small">{c.club.planLabel[s.plan] ?? s.plan}</span></th>
							<td class="num">{chf(s.price)} {c.common[s.interval]}</td>
							<td>{#if s.status === 'past_due'}<span class="tag bad">{t.pastDue}</span>{:else}<span class="small muted">{s.status === 'cancelling' ? t.until : t.paidTo} {dateText(s.end, lang)}</span>{/if}</td>
							<td class="act">{#if s.status !== 'cancelling'}<form method="POST" action="?/cancel" {@attach enhance(sure(t.cancelSure))}><input type="hidden" name="id" value={s.id} /><button class="link small muted">{t.cancel}</button></form>{/if}</td>
						</tr>
					{/each}
				</tbody></table>
			{:else}<p class="empty">{t.noServices}</p>{/if}
		</div>
	</section>

	{#if data.vpn}
		<section id="vpn">
			<div class="side"><h2>{t.vpnTitle}</h2></div>
			<div class="content">
				{#if data.vpn.ready}
					<p>{t.vpnText}</p>
					<div class="row">
						<a class="btn sm" href="https://airvpn.org/client/" target="_blank" rel="noopener noreferrer">{t.vpnLink}<Icon name="external" size={16} /></a>
						{#if r.vpnLogin && !hidden}<button class="btn sm quiet" onclick={() => (hidden = true)}>{t.hide}</button>
						{:else}<form method="POST" action="?/reveal" {@attach enhance(keep)}><input type="hidden" name="what" value="vpn" /><button class="btn sm quiet">{t.reveal}</button></form>{/if}
					</div>
					{#if r.vpnLogin && !hidden}<dl class="login">{@render fact(t.user, r.vpnLogin.user)}{@render fact(t.pass, r.vpnLogin.password)}</dl>{/if}
					{#if data.machines.length}
						<div class="table-scroll"><table>
							<thead><tr><th>{t.server}</th><th>{t.device}</th><th>{t.ip}</th><th class="num">{t.port}</th></tr></thead>
							<tbody>{#each data.machines as m (m.id)}<tr><th scope="row">{m.label}</th>{#if m.vpn}<td class="mono">{m.vpn.device}</td><td class="mono">{m.vpn.ip}</td><td class="num">{m.vpn.port}</td>{:else}<td colspan="3" class="muted">{t.reason.provisioning}</td>{/if}</tr>{/each}</tbody>
						</table></div>
					{:else}<p class="muted">{t.vpnNone}</p>{/if}
				{:else}<p class="note warn">{t.vpnWait}</p>{/if}
			</div>
		</section>
	{/if}

	{#if data.llm}
		{const l = $derived(data.llm)}
		<section id="llm">
			<div class="side"><h2>{t.llmTitle}</h2></div>
			<div class="content">
				<div class="row between base"><span>{t.llmSpent}</span><span class="num big">{chf(l.spent)} / {(l.limit / 100).toFixed(2)}</span></div>
				<div class="meter" role="meter" aria-valuemin="0" aria-valuemax={l.limit} aria-valuenow={Math.min(l.spent, l.limit)} aria-label={t.llmSpent}><i class={{ full: l.spent >= l.limit * 0.9 }} style="width: {Math.min(100, (l.spent / l.limit) * 100)}%"></i></div>
				<p class="small muted">{l.requests} {t.llmReq}. {t.llmNote}</p>
				<div class="row">{#each [500, 1000] as a (a)}<form method="POST" action="?/topup"><input type="hidden" name="amount" value={a} /><button class="btn sm">{t.topup(chf(a))}</button></form>{/each}</div>
				<table><thead><tr><th>{t.llmModels}</th><th></th></tr></thead><tbody>{#each l.models as m (m.alias)}<tr><td class="mono">{m.alias}</td><td class="muted">{m.label}</td></tr>{/each}</tbody></table>
			</div>
		</section>
	{/if}

	<section id="domains">
		<div class="side"><h2>{t.domTitle}</h2><a class="small" href="/club#domains">{c.club.domTitle}</a></div>
		<div class="content">
			{#if data.proxy}
				<div class="row between"><span>{t.tunnel}</span><span class="tag {data.proxy.active ? 'good' : 'warn'}">{data.proxy.active ? t.online : live.length ? t.reason.provisioning : t.reason.needs_domain}</span></div>
				<table><thead><tr><th>{t.edges}</th><th>IP</th></tr></thead><tbody>{#each data.proxy.edges as e (e.id)}<tr><td class="mono">{e.id}</td><td class="mono">{e.ips.join(', ')}</td></tr>{/each}</tbody></table>
			{/if}
			{#if !data.domains.length}<p class="empty">{t.domNone}</p>{/if}
			{#each data.domains as d (d.name)}
				<article class="domain">
					<div class="row between"><h3 class="mono">{d.name}</h3><span class="tag {d.status === 'active' ? 'good' : d.status === 'pending' ? 'warn' : 'bad'}">{d.status === 'pending' ? t.pending : d.primary ? t.primary : d.status === 'active' ? 'OK' : d.status}</span></div>
					<div class="row small foot">
						{#if d.expires}<span class="muted">{t.expires} {dateText(d.expires, lang)}</span>{/if}
						{#if d.kind === 'registered' && d.status !== 'pending'}<form method="POST" action="?/renew"><input type="hidden" name="domain" value={d.name} /><button class="link">{t.renew}</button></form>{/if}
						{#if d.status === 'active' && !d.primary}<form method="POST" action="?/primary" {@attach enhance()}><input type="hidden" name="domain" value={d.name} /><button class="link">{t.makePrimary}</button></form>{/if}
					</div>
					{#if d.status === 'active'}
						<details open={d.kind === 'external' && d.dns.length > 0}>
							<summary>{t.dns} <span class="muted">({d.dns.length})</span></summary>
							{#if d.dns.length}
								<p class="small muted">{d.dns[0].state === 'manual' ? t.dnsManual : d.dns[0].state === 'live' ? t.dnsLive : t.dnsSim}</p>
								<table class="dns"><tbody>{#each d.dns as x, i (i)}<tr><td class="mono">{x.type}</td><td class="mono">{x.name}</td><td class="mono val">{x.priority ? `${x.priority} ` : ''}{x.value}</td></tr>{/each}</tbody></table>
							{:else}<p class="small muted">{t.dnsNone}</p>{/if}
						</details>
					{/if}
				</article>
			{/each}
			<form class="inline" method="POST" action="?/external" {@attach enhance()}>
				<label class="field"><span>{t.domOwn}</span><input class="mono" name="domain" required placeholder="home.muster.ch" autocapitalize="none" spellcheck="false" /><small>{t.domOwnHint}</small></label>
				<button class="btn sm">{t.connect}</button>
			</form>
			{#if problem('domains')}<p class="note bad" role="alert">{problem('domains') === 'exists' ? t.domExists : t.badDomain}</p>{/if}
			<p class="small muted">{t.domTransfer}</p>
		</div>
	</section>

	{#if data.backup}
		<section id="backup">
			<div class="side"><h2>{t.bkTitle}</h2></div>
			<div class="content">
				{#if data.backup.ready}<dl>{@render fact(t.bkQuota, gb(data.backup.quota ?? 0))}{@render fact(t.bkHost, data.backup.user ? `${data.backup.user}@${data.backup.host}` : (data.backup.host ?? ''))}{@render fact(t.bkFor, data.backup.machines.join(', ') || '–')}</dl>
				{:else}<p class="note warn">{t.bkWait}</p>{/if}
			</div>
		</section>
	{/if}

	{#if data.mail}
		<section id="mail">
			<div class="side"><h2>{t.mailTitle}</h2></div>
			<div class="content">
				{#if data.mail.address}
					<div class="row between"><h3 class="mono">{data.mail.address}</h3><span class="tag good">OK</span></div>
					{#if r.mailLogin}<dl>{@render fact(t.user, r.mailLogin.user)}{@render fact(t.pass, r.mailLogin.password)}{@render fact('IMAP', r.mailLogin.imap)}{@render fact('SMTP', r.mailLogin.smtp)}</dl>
					{:else}<form method="POST" action="?/reveal" {@attach enhance(keep)}><input type="hidden" name="what" value="mail" /><button class="btn sm quiet">{t.reveal}</button></form>{/if}
				{:else if data.mail.waiting}<p class="note warn">{t.mailWait}</p>
				{:else if !live.length}<p class="note warn">{t.mailNoDomain}</p>
				{:else}
					<p>{t.mailChoose}</p>
					<form class="inline three" method="POST" action="?/mailbox" {@attach enhance()}>
						<label class="field"><span>{t.mailLocal}</span><input name="local" required placeholder="hallo" autocapitalize="none" /></label>
						<label class="field"><span>{t.mailDomain}</span><select name="domain">{#each live as d (d.name)}<option>{d.name}</option>{/each}</select></label>
						<button class="btn sm">{t.mailCreate}</button>
					</form>
				{/if}
				{#if problem('mail')}<p class="note bad" role="alert">{t.mailBad}</p>{/if}
			</div>
		</section>
	{/if}

	<section id="orders">
		<div class="side"><h2>{t.orders}</h2></div>
		<div class="content">
			{#if data.orders.length}
				<table class="subs"><tbody>{#each data.orders as o (o.id)}<tr><th scope="row" class="mono">{o.id}</th><td>{dateText(o.at, lang)}</td><td>{c.order.st[o.status] ?? o.status}</td><td class="num">{chf(o.total)}</td><td class="act"><a href="/orders/{o.id}">{t.open}</a>{#if o.kind === 'mail-in'}<br /><a href="/orders/{o.id}/rma">{c.order.slip.title}</a>{/if}</td></tr>{/each}</tbody></table>
			{:else}<p class="empty">{t.noOrders}</p>{/if}
		</div>
	</section>

	<section id="billing">
		<div class="side"><h2>{t.billing}</h2></div>
		<div class="content">
			{#if data.portal}<form method="POST" action="?/portal"><button class="btn">{t.portal}<Icon name="external" size={16} /></button></form>{:else}<p class="muted">{t.portalNone}</p>{/if}
			{#if problem('billing')}<p class="note bad" role="alert">{t.portalFail}</p>{/if}
			{#if data.payments.length}<table><thead><tr><th>{t.paid}</th><th></th><th class="num">{t.amount}</th></tr></thead><tbody>{#each data.payments as p, i (i)}<tr><td>{dateText(p.at, lang)}</td><td>{p.ref}</td><td class="num">{chf(p.amount)}</td></tr>{/each}</tbody></table>{/if}
		</div>
	</section>
</div>

<style>
	.head { grid-template-columns: 1fr auto; align-items: end; }
	.head p { margin-top: 0.75rem; }
	section { display: grid; grid-template-columns: minmax(12rem, 3fr) minmax(0, 9fr); gap: 1.25rem 3rem; padding: 2.5rem 0; border-top: 1px solid var(--ink); scroll-margin-top: 1rem; }
	section:last-child { padding-bottom: 5rem; }
	h2 { font-size: 1.375rem; }
	.side { display: grid; gap: 0.75rem; align-content: start; justify-items: start; }
	.content { display: grid; gap: 1.25rem; min-width: 0; }
	.content > p { margin: 0; }
	.empty { border: 0; padding: 0; }
	.machine, .domain { display: grid; gap: 1rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--line-strong); }
	.machine h3 { font-size: 1.25rem; }
	dl { margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 0.875rem 2rem; }
	.full { grid-column: 1 / -1; }
	dt { font-size: 0.8125rem; color: var(--graphite); }
	dd { margin: 0; font-family: var(--mono); font-size: 0.875rem; overflow-wrap: anywhere; }
	.sync { color: var(--pine); margin-left: 0.5rem; }
	.login { border: 1px solid var(--line-strong); border-radius: 3px; background: var(--surface); padding: 1rem; }
	details p { margin: 0.625rem 0; }
	.svc { padding: 0.75rem 0; border-top: 1px solid var(--line); }
	.svc table { font-size: 0.8125rem; margin-top: 0.25rem; }
	.svc td, .dns td { padding-block: 0.35rem; border: 0; }
	.svc td:first-child { width: 48%; }
	.val { overflow-wrap: anywhere; word-break: break-all; }
	.foot { gap: 0.5rem 1.5rem; }
	.pair ol { margin-top: 1.25rem; counter-reset: s; display: grid; gap: 1.25rem; }
	.pair li { counter-increment: s; display: grid; gap: 0.5rem; padding-left: 2rem; position: relative; }
	.pair li::before { content: counter(s); position: absolute; left: 0; font: 500 0.9375rem/1.7 var(--mono); color: var(--red); }
	.copy { display: flex; gap: 0.75rem; align-items: center; justify-content: space-between; border: 1px solid var(--line); border-radius: 3px; padding: 0.375rem 0.375rem 0.375rem 0.75rem; background: var(--paper); }
	.copy code { overflow-wrap: anywhere; }
	.inline { display: grid; grid-template-columns: minmax(0, 24rem) auto; gap: 0.75rem; align-items: start; justify-content: start; }
	.inline.three { grid-template-columns: minmax(0, 12rem) minmax(0, 16rem) auto; }
	.inline .btn { margin-top: 1.7rem; min-height: 2.75rem; }
	.subs th span { display: block; font-weight: 400; }
	.act { text-align: right; }
	.meter { height: 0.625rem; background: var(--line); border-radius: 1px; overflow: hidden; }
	.meter i { display: block; height: 100%; background: var(--pine); }
	.meter i.full { background: var(--amber); }
	.big { font-size: 1.25rem; font-weight: 550; }
	.base { align-items: baseline; }
	@media (max-width: 60rem) { section { grid-template-columns: minmax(0, 1fr); } .side { grid-template-columns: 1fr auto; align-items: center; width: 100%; } }
	@media (max-width: 45rem) {
		.inline, .inline.three { grid-template-columns: minmax(0, 1fr); } .inline .btn { margin-top: 0; justify-self: start; }
		.subs tr { display: grid; grid-template-columns: 1fr auto; padding: 0.75rem 0; border-bottom: 1px solid var(--line); gap: 0.125rem 1rem; }
		.subs :is(th, td) { border: 0; padding: 0; } .subs .act { grid-column: 2; }
		.svc tr { display: grid; } .svc td:first-child { width: auto; padding-bottom: 0; }
	}
</style>
