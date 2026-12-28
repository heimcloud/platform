<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	let { data } = $props();
	const de = $derived(data.to === 'de');
	const host = $derived(new URL(data.siteUrl).host);
	const address = $derived(`https://neo.${data.domain ?? '____________________'}`);
	const steps = $derived(
		de
			? [['Netzwerkkabel einstecken', 'Verbinde die Box mit einem freien Anschluss an deinem Router.'], ['Netzteil einstecken', 'Die Box startet von selbst. Das dauert etwa zwei Minuten.'], ['Im Browser öffnen', `Öffne ${address} und melde dich mit den Angaben unten an. Ändere dann gleich das Passwort.`], ['Ins Konto schauen', `Auf ${host}/account siehst du, ob deine Box verbunden ist und welche Dienste laufen.`]]
			: [['Plug in the network cable', 'Connect the box to a free port on your router.'], ['Plug in the power supply', 'The box starts by itself. This takes about two minutes.'], ['Open it in your browser', `Open ${address} and sign in with the details below. Then change the password right away.`], ['Look at your account', `At ${host}/account you see whether your box is connected and which services run.`]]
	);
</script>

<svelte:head><title>Welcome {data.id}</title></svelte:head>
<div class="no-print row between"><a href="/admin/orders/{data.id}">Back to the order</a><button class="btn primary" onclick={() => window.print()}><Icon name="print" />Print</button></div>
<article lang={data.to}>
	<header><Logo /><span class="mono">{data.id}</span></header>
	<h1>{de ? 'Willkommen zuhause' : 'Welcome home'}{data.name ? `, ${data.name}` : ''}.</h1>
	<p class="lead">{de ? 'Deine Box ist fertig eingerichtet und getestet.' : 'Your box is set up and tested.'}</p>
	<ol>{#each steps as [t, d], i (t)}<li><span class="mono">{i + 1}</span><div><h2>{t}</h2><p>{d}</p></div></li>{/each}</ol>
	<dl><div><dt>{de ? 'Benutzer' : 'User name'}</dt><dd></dd></div><div><dt>{de ? 'Start-Passwort' : 'Start password'}</dt><dd></dd></div></dl>
	<p class="note">{de ? 'Wichtig: Trage in Neo unter System → SSH deinen eigenen SSH-Schlüssel (ssh-ed25519) ein und bewahre ihn auch ausserhalb der Box auf. Geht die Box kaputt, öffnet nur dieser Schlüssel deine Backups. Wir haben unseren Zugang vor dem Versand entfernt und können dir dann nicht helfen.' : 'Important: in Neo, under System → SSH, add your own SSH key (ssh-ed25519) and keep a copy away from the box. If the box breaks, only this key opens your backups. We removed our access before shipping and cannot help you then.'}</p>
	<footer class="small muted"><p>{de ? 'Fragen?' : 'Questions?'} {data.contact}</p><p>{de ? 'Die Software auf deiner Box ist Neo (MIT), aufgebaut auf NixOS. Alle Projekte und Lizenzen:' : 'The software on your box is Neo (MIT), built on NixOS. All projects and licences:'} {host}/credits</p></footer>
</article>

<style>
	dl { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin: 0; }
	dt { color: var(--graphite); font-size: 0.875rem; }
	dd { margin: 0; height: 2rem; border-bottom: 1px solid var(--ink); }
	article { max-width: 46rem; margin: 1.5rem auto 0; background: #fff; border: 1px solid var(--line); padding: clamp(1.5rem, 5vw, 3.5rem); display: grid; gap: 1.75rem; }
	header { display: flex; justify-content: space-between; border-bottom: 1px solid var(--ink); padding-bottom: 1rem; }
	article h1 { font-size: 2.5rem !important; margin-top: 1rem; }
	li { display: grid; grid-template-columns: 2.5rem 1fr; padding: 1rem 0; border-top: 1px solid var(--line); }
	li > span { color: var(--red); font-size: 1.125rem; }
	li p { color: var(--graphite); margin-top: 0.25rem; }
	@media print { article { border: 0; padding: 0; margin: 0; max-width: none; } }
</style>
