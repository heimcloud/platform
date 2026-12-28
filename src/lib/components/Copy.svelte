<script lang="ts">
	import Icon from './Icon.svelte';
	let { text, label = 'Kopieren', done = 'Kopiert' }: { text: string; label?: string; done?: string } = $props();
	let copied = $state(false);
	async function copy() {
		await navigator.clipboard.writeText(text);
		copied = true;
		setTimeout(() => (copied = false), 1800);
	}
</script>

<button type="button" class="btn sm quiet" onclick={copy} aria-live="polite"><Icon name={copied ? 'check' : 'copy'} size={16} />{copied ? done : label}</button>
