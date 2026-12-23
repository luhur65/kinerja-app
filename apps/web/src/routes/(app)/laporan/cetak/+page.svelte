<script lang="ts">
	import { page } from '$app/state';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import LaporanViewer from '#lib/components/app/laporan-viewer.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const kembali = $derived(`${data.rekap ? '/laporan/rekap' : '/laporan'}${page.url.search}`);
</script>

<PageHeader title={data.rekap ? 'Cetak Rekap Kinerja' : 'Cetak Laporan Kinerja'}>
	{#snippet actions()}<Button variant="outline" href={kembali}>Kembali</Button>{/snippet}
</PageHeader>

{#if data.cetak.jumlah === 0}
	<EmptyState title="Tidak ada data untuk dicetak" description="Ubah periode atau saringannya." />
{:else}
	<LaporanViewer cetak={data.cetak} />
{/if}
