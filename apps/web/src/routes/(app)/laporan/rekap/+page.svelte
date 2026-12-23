<script lang="ts">
	import {
		PREDIKAT,
		PREDIKAT_LABEL,
		STATUS_KINERJA,
		STATUS_KINERJA_LABEL,
		type RekapItem
	} from '@kinerja/shared';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import LaporanFilter from '#lib/components/app/laporan-filter.svelte';
	import LaporanHeader from '#lib/components/app/laporan-header.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const angka = 'text-right tabular-nums';
	const columns: Column<RekapItem>[] = [
		{ key: 'pegawai', label: 'Pegawai', class: 'min-w-44 whitespace-normal', cell: pegawai },
		{ key: 'total', label: 'Jumlah', class: angka, value: (r) => r.total },
		...STATUS_KINERJA.map((s) => ({
			key: s,
			label: s === 'menunggu' ? 'Menunggu' : STATUS_KINERJA_LABEL[s],
			class: angka,
			value: (r: RekapItem) => r.status[s]
		})),
		...PREDIKAT.map((p) => ({
			key: p,
			label: PREDIKAT_LABEL[p],
			class: angka,
			value: (r: RekapItem) => r.predikat[p]
		}))
	];
</script>

{#snippet pegawai(row: RekapItem)}
	<span class="block font-medium">{row.pegawai.nama}</span>
	<span class="block text-xs text-muted-foreground">{row.pegawai.wilayahBinaan ?? '-'}</span>
{/snippet}

{#snippet filters()}<LaporanFilter opsi={data.opsi} periode={data.periode} />{/snippet}

<LaporanHeader jenis="rekap" />

<DataTable
	rows={data.rekap}
	meta={{ page: 1, pageSize: Math.max(data.rekap.length, 1), total: data.rekap.length }}
	{columns}
	rowKey={(r: RekapItem) => r.pegawai.id}
	caption="Rekap kinerja per pegawai"
	{filters}
	emptyTitle="Belum ada pegawai"
/>
