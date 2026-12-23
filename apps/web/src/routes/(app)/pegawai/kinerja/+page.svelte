<script lang="ts">
	import { page } from '$app/state';
	import {
		NAMA_BULAN,
		PREDIKAT_LABEL,
		STATUS_KINERJA,
		STATUS_KINERJA_LABEL,
		formatTanggalWaktu,
		type KinerjaListItem
	} from '@kinerja/shared';
	import Paperclip from '@lucide/svelte/icons/paperclip';
	import Plus from '@lucide/svelte/icons/plus';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import NativeSelect from '#lib/components/app/native-select.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	const tahun = $derived(Array.from({ length: 5 }, (_, i) => String(data.tahunIni - i)));

	const columns: Column<KinerjaListItem>[] = [
		{ key: 'pekerjaan', label: 'Pekerjaan', class: 'whitespace-normal', cell: pekerjaan },
		{
			key: 'waktu',
			label: 'Waktu',
			class: 'hidden md:table-cell',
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

{#snippet pekerjaan(row: KinerjaListItem)}
	<a href="/pegawai/kinerja/{row.kode}" class="block hover:underline">
		<span class="line-clamp-2 font-medium break-words">{row.deskripsiPekerjaan}</span>
		<span class="flex items-center gap-1 font-mono text-xs text-muted-foreground">
			{row.kode}
			{#if row.adaLampiran}<Paperclip class="size-3" aria-label="Ada lampiran" />{/if}
		</span>
		<span class="text-xs text-muted-foreground md:hidden">{formatTanggalWaktu(row.tanggal)}</span>
	</a>
{/snippet}

{#snippet status(row: KinerjaListItem)}<StatusBadge status={row.status} />{/snippet}

{#snippet filters()}
	<NativeSelect
		name="bulan"
		aria-label="Bulan"
		placeholder="Semua bulan"
		options={NAMA_BULAN.map((label, i) => ({ value: String(i + 1), label }))}
		value={param('bulan')}
		class="sm:w-40"
	/>
	<NativeSelect
		name="tahun"
		aria-label="Tahun"
		placeholder="Semua tahun"
		options={tahun.map((t) => ({ value: t, label: t }))}
		value={param('tahun') || (param('bulan') ? String(data.tahunIni) : '')}
		class="sm:w-36"
	/>
	<NativeSelect
		name="status"
		aria-label="Status"
		placeholder="Semua status"
		options={STATUS_KINERJA.map((s) => ({ value: s, label: STATUS_KINERJA_LABEL[s] }))}
		value={param('status')}
		class="sm:w-48"
	/>
{/snippet}

<PageHeader title="Kinerja Saya" description="Riwayat kinerja yang Anda catat.">
	{#snippet actions()}
		<Button href="/pegawai/kinerja/baru"><Plus /> Input kinerja</Button>
	{/snippet}
</PageHeader>

<DataTable
	rows={data.list.data}
	meta={data.list.meta}
	{columns}
	rowKey={(r: KinerjaListItem) => r.kode}
	caption="Daftar kinerja saya"
	searchPlaceholder="Cari pekerjaan atau kode…"
	{filters}
	emptyTitle="Belum ada kinerja"
	emptyDescription="Catat kinerja pertama Anda lewat tombol Input kinerja."
/>
