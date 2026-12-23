<script lang="ts">
	import { page } from '$app/state';
	import Printer from '@lucide/svelte/icons/printer';
	import { Button } from '#lib/components/ui/button/index.js';
	import PageHeader from './page-header.svelte';

	let { jenis }: { jenis: 'kinerja' | 'rekap' } = $props();

	/** Bawa saringan aktif ke tab lain & halaman cetak, tanpa nomor halaman. */
	const qs = $derived.by(() => {
		const entries = [...page.url.searchParams].filter(([k]) => k !== 'page' && k !== 'pageSize');
		return entries.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
	});
	const tabs = [
		{ id: 'kinerja', href: '/laporan', label: 'Daftar kinerja' },
		{ id: 'rekap', href: '/laporan/rekap', label: 'Rekap per pegawai' }
	];
</script>

<PageHeader title="Laporan" description="Laporan kinerja pegawai per periode.">
	{#snippet actions()}
		<Button href="/laporan/cetak?jenis={jenis}&{qs}"><Printer /> Cetak / unduh</Button>
	{/snippet}
</PageHeader>

<nav class="mb-4 flex gap-2" aria-label="Jenis laporan">
	{#each tabs as tab (tab.id)}
		<Button
			href="{tab.href}?{qs}"
			size="sm"
			variant={tab.id === jenis ? 'secondary' : 'ghost'}
			aria-current={tab.id === jenis ? 'page' : undefined}
		>
			{tab.label}
		</Button>
	{/each}
</nav>
