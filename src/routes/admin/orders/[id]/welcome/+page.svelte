<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	let { data } = $props();
	const de = $derived(data.to === 'de');
	const host = $derived(new URL(data.siteUrl).host);
	const address = $derived(`https://neo.${data.domain ?? '____________________'}`);
	/** A box without a drive: the buyer installs Neo, so there is no address or password from us yet. */
	const ownSteps = $derived(
		de
			? [['Disk einbauen', 'Baue deine Disk ein, bevor du das Netzteil einsteckst.'], ['Netzwerkkabel und Netzteil einstecken', 'Verbinde die Box mit einem freien Anschluss an deinem Router und dann mit dem Strom.'], ['Neo installieren', 'Die Anleitung findest du auf github.com/madebydamo/neo. Neo ist gratis und Open Source.'], ['Konto öffnen', `Unter ${host}/account verbindest du dein Neo mit den Diensten, die du gebucht hast.`]]
			: [['Install your drive', 'Fit your drive before you plug in the power supply.'], ['Plug in the network cable and the power supply', 'Connect the box to a free port on your router, then to the power.'], ['Install Neo', 'You find the instructions at github.com/madebydamo/neo. Neo is free and open source.'], ['Open your account', `At ${host}/account you connect your Neo to the services you ordered.`]]
	);
	const readySteps = $derived(
		de
			? [['Netzwerkkabel einstecken', 'Verbinde die Box mit einem freien Anschluss an deinem Router.'], ['Netzteil einstecken', 'Die Box startet von selbst. Das dauert etwa zwei Minuten.'], ['Im Browser öffnen', `Öffne ${address} und melde dich mit den Angaben unten an. Ändere danach gleich das Passwort.`], ['Konto öffnen', `Unter ${host}/account siehst du, ob deine Box verbunden ist und welche Dienste laufen.`]]
			: [['Plug in the network cable', 'Connect the box to a free port on your router.'], ['Plug in the power supply', 'The box starts by itself. This takes about two minutes.'], ['Open it in your browser', `Open ${address} and sign in with the details below. Then change the password right away.`], ['Open your account', `At ${host}/account you can see whether your box is connected and which services run.`]]
	);
</script>

<svelte:head><title>Welcome {data.id}</title></svelte:head>
<div class="no-print row between"><a href="/admin/orders/{data.id}">Back to the order</a><button class="btn primary" onclick={() => window.print()}><Icon name="print" />Print</button></div>
<article lang={data.to}>
	<header><Logo /><span class="mono">{data.id}</span></header>
	<h1>{de ? 'Willkommen zuhause' : 'Welcome home'}{data.name ? `, ${data.name}` : ''}.</h1>
	{#if data.hardwareOnly}<p class="note warn">{de ? 'Nur Hardware: Neo ist nicht vorinstalliert, weil du deine eigene Disk einbaust.' : 'Hardware-only shipment: Neo is not pre-installed, because you fit your own drive.'}</p>
	{:else}<p class="lead">{de ? 'Deine Box ist fertig eingerichtet und getestet.' : 'Your box is set up and tested.'}</p>{/if}
	<ol>{#each data.hardwareOnly ? ownSteps : readySteps as [t, d], i (t)}<li><span class="mono">{i + 1}</span><div><h2>{t}</h2><p>{d}</p></div></li>{/each}</ol>
	{#if !data.hardwareOnly}
	<dl><div><dt>{de ? 'Benutzer' : 'User name'}</dt><dd></dd></div><div><dt>{de ? 'Start-Passwort' : 'Start password'}</dt><dd></dd></div></dl>
	<p class="note">{de ? 'Wichtig: Trage in Neo unter System → SSH deinen eigenen SSH-Schlüssel (ssh-ed25519) ein und bewahre ihn auch ausserhalb der Box auf. Geht die Box kaputt, kommst du nur damit an deine Backups. Unseren Zugang haben wir vor dem Versand entfernt, wir können dir dann nicht helfen.' : 'Important: in Neo, under System → SSH, add your own SSH key (ssh-ed25519) and keep a copy away from the box. If the box breaks, only this key opens your backups. We removed our access before shipping and cannot help you then.'}</p>
	{/if}
	<footer class="small muted"><p>{de ? 'Fragen?' : 'Questions?'} {data.contact}</p><p>{data.hardwareOnly ? '' : de ? 'Die Software auf deiner Box ist Neo (MIT), gebaut auf NixOS. ' : 'The software on your box is Neo (MIT), built on NixOS. '}{de ? 'Alle Projekte und Lizenzen:' : 'All projects and licences:'} {host}/credits</p></footer>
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
