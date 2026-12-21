<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { toast } from 'svelte-sonner';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Tampilkan pesan flash dari server sekali saja (dibedakan lewat id)
	let shownFlash = '';
	$effect(() => {
		const flash = data.flash;
		if (!flash || flash.id === shownFlash) return;
		shownFlash = flash.id;
		toast[flash.type](flash.message);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>SIFO Kinerja</title>
</svelte:head>

<Toaster richColors position="top-right" />
{@render children()}
