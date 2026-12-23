<script lang="ts">
	import { page } from '$app/state';
	import {
		FILTER_KINERJA,
		FILTER_KINERJA_LABEL,
		PREDIKAT_LABEL,
		formatTanggalWaktu,
		type KinerjaAdminListItem
	} from '@kinerja/shared';
	import Paperclip from '@lucide/svelte/icons/paperclip';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import NativeSelect from '#lib/components/app/native-select.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import RentangTanggal from '#lib/components/app/rentang-tanggal.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const param = (key: string) => page.url.searchParams.get(key) ?? '';

	const columns: Column<KinerjaAdminListItem>[] = [
		{ key: 'pekerjaan', label: 'Pekerjaan', class: 'whitespace-normal', cell: pekerjaan },
		{
			key: 'pegawai',
			label: 'Pegawai',
			class: 'hidden whitespace-normal md:table-cell',
			cell: peg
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

{#snippet pekerjaan(row: KinerjaAdminListItem)}
	<a href="/admin/kinerja/{row.kode}" class="block hover:underline">
		<span class="line-clamp-2 font-medium break-words">{row.deskripsiPekerjaan}</span>
		<span class="flex items-center gap-1 font-mono text-xs text-muted-foreground">
			{row.kode}
			{#if row.adaLampiran}<Paperclip class="size-3" aria-label="Ada lampiran" />{/if}
		</span>
		<span class="block text-xs text-muted-foreground md:hidden">{row.pegawai.nama}</span>
		<span class="block text-xs text-muted-foreground lg:hidden">
			{formatTanggalWaktu(row.tanggal)}
		</span>
	</a>
{/snippet}

{#snippet peg(row: KinerjaAdminListItem)}
	<span class="block">{row.pegawai.nama}</span>
	<span class="block text-xs text-muted-foreground">{row.pegawai.wilayahBinaan ?? '-'}</span>
{/snippet}

{#snippet status(row: KinerjaAdminListItem)}<StatusBadge status={row.status} />{/snippet}

{#snippet filters()}
	<NativeSelect
		name="status"
		aria-label="Status"
		options={FILTER_KINERJA.map((s) => ({ value: s, label: FILTER_KINERJA_LABEL[s] }))}
		value={param('status') || 'menunggu'}
		class="sm:w-48"
	/>
	<NativeSelect
		name="wilayah"
		aria-label="Wilayah binaan"
		placeholder="Semua wilayah"
		options={data.wilayah.map((w) => ({ value: String(w.id), label: w.nama }))}
		value={param('wilayah')}
		class="sm:w-44"
	/>
	<RentangTanggal />
{/snippet}

<PageHeader
	title="Verifikasi Kinerja"
	description="Terima atau tolak kinerja yang diajukan pegawai."
/>

<DataTable
	rows={data.list.data}
	meta={data.list.meta}
	{columns}
	rowKey={(r: KinerjaAdminListItem) => r.kode}
	caption="Daftar kinerja pegawai"
	searchPlaceholder="Cari nama, NIP, pekerjaan, kode…"
	{filters}
	emptyTitle="Tidak ada kinerja yang menunggu"
	emptyDescription="Semua kinerja sudah diverifikasi. Ubah status untuk melihat yang lain."
/>
