<script lang="ts">
	import { page } from '$app/state';
	import { PREDIKAT, PREDIKAT_LABEL, formatTanggal, type EvaluasiListItem } from '@kinerja/shared';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import NativeSelect from '#lib/components/app/native-select.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import RentangTanggal from '#lib/components/app/rentang-tanggal.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const columns: Column<EvaluasiListItem>[] = [
		{ key: 'pegawai', label: 'Pegawai', class: 'whitespace-normal', cell: pegawai },
		{
			key: 'kinerja',
			label: 'Kinerja',
			class: 'hidden whitespace-normal md:table-cell',
			cell: kin
		},
		{
			key: 'tanggal',
			label: 'Tanggal evaluasi',
			class: 'hidden sm:table-cell',
			value: (r) => formatTanggal(r.tanggal)
		},
		{ key: 'predikat', label: 'Predikat', class: 'w-32', cell: predikat }
	];
</script>

{#snippet pegawai(row: EvaluasiListItem)}
	<a href="/admin/kinerja/{row.kinerja.kode}" class="block hover:underline">
		<span class="block font-medium">{row.pegawai.nama}</span>
		<span class="block font-mono text-xs text-muted-foreground">{row.kode}</span>
		<span class="block text-xs text-muted-foreground sm:hidden">{formatTanggal(row.tanggal)}</span>
	</a>
{/snippet}

{#snippet kin(row: EvaluasiListItem)}
	<span class="line-clamp-2 break-words">{row.kinerja.deskripsiPekerjaan}</span>
	<span class="font-mono text-xs text-muted-foreground">{row.kinerja.kode}</span>
{/snippet}

{#snippet predikat(row: EvaluasiListItem)}
	<Badge variant="secondary">{PREDIKAT_LABEL[row.predikat]}</Badge>
{/snippet}

{#snippet filters()}
	<NativeSelect
		name="predikat"
		aria-label="Predikat"
		placeholder="Semua predikat"
		options={PREDIKAT.map((p) => ({ value: p, label: PREDIKAT_LABEL[p] }))}
		value={page.url.searchParams.get('predikat') ?? ''}
		class="sm:w-44"
	/>
	<RentangTanggal />
{/snippet}

<PageHeader title="Evaluasi" description="Evaluasi yang sudah diberikan atas kinerja pegawai.">
	{#snippet actions()}
		<Button href="/admin/kinerja?status=belum_dievaluasi">Lihat yang belum dievaluasi</Button>
	{/snippet}
</PageHeader>

<DataTable
	rows={data.list.data}
	meta={data.list.meta}
	{columns}
	rowKey={(r: EvaluasiListItem) => r.kode}
	caption="Daftar evaluasi"
	searchPlaceholder="Cari nama, NIP, atau kode…"
	{filters}
	emptyTitle="Belum ada evaluasi"
	emptyDescription="Buka kinerja yang sudah diverifikasi lalu pilih Beri evaluasi."
/>
