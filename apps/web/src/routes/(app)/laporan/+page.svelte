<script lang="ts">
	import { PREDIKAT_LABEL, formatTanggalWaktu, type KinerjaAdminListItem } from '@kinerja/shared';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import LaporanFilter from '#lib/components/app/laporan-filter.svelte';
	import LaporanHeader from '#lib/components/app/laporan-header.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const columns: Column<KinerjaAdminListItem>[] = [
		{ key: 'pegawai', label: 'Pegawai', class: 'min-w-44 whitespace-normal', cell: pegawai },
		{
			key: 'pekerjaan',
			label: 'Pekerjaan',
			class: 'hidden whitespace-normal md:table-cell',
			cell: pekerjaan
		},
		{
			key: 'waktu',
			label: 'Waktu',
			class: 'hidden lg:table-cell',
			value: (r) => formatTanggalWaktu(r.tanggal)
		},
		{ key: 'status', label: 'Status', class: 'w-40', cell: status },
		{
			key: 'evaluasi',
			label: 'Evaluasi',
			class: 'hidden sm:table-cell',
			value: (r) => (r.predikat ? PREDIKAT_LABEL[r.predikat] : null)
		}
	];
</script>

{#snippet pegawai(row: KinerjaAdminListItem)}
	<a href="/laporan/kinerja/{row.kode}" class="block hover:underline">
		<span class="block font-medium">{row.pegawai.nama}</span>
		<span class="block font-mono text-xs text-muted-foreground">{row.kode}</span>
		<span class="line-clamp-2 text-xs break-words md:hidden">{row.deskripsiPekerjaan}</span>
		<span class="block text-xs text-muted-foreground lg:hidden">
			{formatTanggalWaktu(row.tanggal)}
		</span>
	</a>
{/snippet}

{#snippet pekerjaan(row: KinerjaAdminListItem)}
	<span class="line-clamp-2 break-words">{row.deskripsiPekerjaan}</span>
{/snippet}

{#snippet status(row: KinerjaAdminListItem)}<StatusBadge status={row.status} />{/snippet}

{#snippet filters()}<LaporanFilter opsi={data.opsi} periode={data.periode} status />{/snippet}

<LaporanHeader jenis="kinerja" />

<DataTable
	rows={data.list.data}
	meta={data.list.meta}
	{columns}
	rowKey={(r: KinerjaAdminListItem) => r.kode}
	caption="Laporan kinerja"
	{filters}
	emptyTitle="Belum ada kinerja bulan ini"
	emptyDescription="Pilih periode lain untuk melihat laporan."
/>
