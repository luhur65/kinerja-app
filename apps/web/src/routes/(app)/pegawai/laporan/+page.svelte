<script lang="ts">
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import LaporanViewer from '#lib/components/app/laporan-viewer.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PeriodeFilter from '#lib/components/app/periode-filter.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	title="Laporan Saya"
	description="Unduh laporan kinerja Anda per bulan atau per tahun."
/>

<form
	method="GET"
	class="mb-4 flex flex-col gap-2 sm:flex-row"
	data-sveltekit-reset="false"
	data-sveltekit-replacestate
>
	<PeriodeFilter {...data.periode} />
	<Button type="submit" variant="secondary">Tampilkan</Button>
</form>

{#if data.cetak?.jumlah === 0}
	<EmptyState title="Tidak ada kinerja di periode ini" description="Pilih bulan atau tahun lain." />
{:else if data.cetak}
	<LaporanViewer cetak={data.cetak} />
{/if}
