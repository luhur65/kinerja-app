<script lang="ts">
	import { page } from '$app/state';
	import { ROLE_LABEL, type PegawaiListItem } from '@kinerja/shared';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import NativeSelect from '#lib/components/app/native-select.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PegawaiAvatar from '#lib/components/app/pegawai-avatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	const refs = (items: { id: number; nama: string }[]) =>
		items.map((r) => ({ value: String(r.id), label: r.nama }));

	const columns: Column<PegawaiListItem>[] = [
		{ key: 'nama', label: 'Pegawai', cell: nama },
		{
			key: 'jabatan',
			label: 'Jabatan',
			class: 'hidden whitespace-normal md:table-cell',
			value: (r) => r.jabatan
		},
		{
			key: 'wilayah',
			label: 'Wilayah binaan',
			class: 'hidden lg:table-cell',
			value: (r) => r.wilayahBinaan
		},
		{ key: 'status', label: 'Status', class: 'w-28', cell: status }
	];
</script>

{#snippet nama(row: PegawaiListItem)}
	<a href="/admin/pegawai/{row.id}" class="flex items-center gap-3 hover:underline">
		<PegawaiAvatar nama={row.nama} fotoUrl={row.fotoUrl} />
		<span class="min-w-0">
			<span class="block font-medium whitespace-normal">{row.nama}</span>
			<span class="block font-mono text-xs text-muted-foreground">{row.nip}</span>
		</span>
	</a>
{/snippet}

{#snippet status(row: PegawaiListItem)}
	<div class="flex flex-wrap gap-1">
		<Badge variant={row.isActive ? 'secondary' : 'destructive'}>
			{row.isActive ? 'Aktif' : 'Nonaktif'}
		</Badge>
		{#if row.role !== 'pegawai'}<Badge variant="outline">{ROLE_LABEL[row.role]}</Badge>{/if}
	</div>
{/snippet}

{#snippet filters()}
	<NativeSelect
		name="jabatan"
		aria-label="Jabatan"
		placeholder="Semua jabatan"
		options={refs(data.opsi.jabatan)}
		value={param('jabatan')}
		class="sm:w-48"
	/>
	<NativeSelect
		name="wilayah"
		aria-label="Wilayah binaan"
		placeholder="Semua wilayah"
		options={refs(data.opsi.wilayahBinaan)}
		value={param('wilayah')}
		class="sm:w-44"
	/>
	<NativeSelect
		name="status"
		aria-label="Status"
		options={[
			{ value: 'aktif', label: 'Aktif' },
			{ value: 'nonaktif', label: 'Nonaktif' },
			{ value: 'semua', label: 'Semua status' }
		]}
		value={param('status') || 'aktif'}
		class="sm:w-36"
	/>
{/snippet}

<PageHeader title="Data Pegawai" description="Data kepegawaian beserta akun login.">
	{#snippet actions()}
		<Button href="/admin/pegawai/baru"><UserPlus /> Tambah pegawai</Button>
	{/snippet}
</PageHeader>

<DataTable
	rows={data.list.data}
	meta={data.list.meta}
	{columns}
	rowKey={(r: PegawaiListItem) => r.id}
	caption="Daftar pegawai"
	searchPlaceholder="Cari nama atau NIP…"
	{filters}
	emptyTitle="Belum ada pegawai"
/>
