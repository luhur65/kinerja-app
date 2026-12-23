<script lang="ts">
	import { page } from '$app/state';
	import { MASTER_CONFIG, type MasterItem } from '@kinerja/shared';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import ConfirmDialog from '#lib/components/app/confirm-dialog.svelte';
	import type { Column } from '#lib/components/app/data-table.js';
	import DataTable from '#lib/components/app/data-table.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const config = $derived(MASTER_CONFIG[data.entity]);
	const noun = $derived(config.label.toLowerCase());
	const deleteAction = $derived(`?/hapus${page.url.search ? `&${page.url.search.slice(1)}` : ''}`);

	const columns = $derived.by(() => {
		const cols: Column<MasterItem>[] = [
			{ key: 'kode', label: 'Kode', class: 'w-24 font-mono text-xs', value: (r) => r.kode },
			{ key: 'nama', label: 'Nama', class: 'whitespace-normal', value: (r) => r.nama }
		];
		if (config.hasRegion) {
			cols.push(
				{
					key: 'kecamatan',
					label: 'Kecamatan',
					class: 'hidden md:table-cell',
					value: (r) => r.kecamatan
				},
				{
					key: 'kabupaten',
					label: 'Kabupaten',
					class: 'hidden md:table-cell',
					value: (r) => r.kabupaten
				},
				{
					key: 'kodePos',
					label: 'Kode pos',
					class: 'hidden lg:table-cell',
					value: (r) => r.kodePos
				}
			);
		}
		cols.push(
			{
				key: 'pegawai',
				label: 'Pegawai',
				class: 'hidden w-24 text-right sm:table-cell',
				value: (r) => r.jumlahPegawai
			},
			{ key: 'aksi', label: 'Aksi', class: 'w-24 text-right', cell: aksi }
		);
		return cols;
	});
</script>

{#snippet aksi(row: MasterItem)}
	<div class="flex justify-end gap-1">
		<Button
			variant="ghost"
			size="icon-sm"
			href="/admin/master/{data.entity}/{row.id}"
			aria-label="Ubah {row.nama}"
		>
			<Pencil />
		</Button>
		<ConfirmDialog
			title="Hapus {noun}?"
			description={`"${row.nama}" (${row.kode}) akan dihapus permanen.`}
			action={deleteAction}
			fields={{ id: String(row.id) }}
			confirmLabel="Ya, hapus"
			destructive
		>
			{#snippet trigger({ props })}
				<Button {...props} variant="ghost" size="icon-sm" aria-label="Hapus {row.nama}">
					<Trash2 class="text-destructive" />
				</Button>
			{/snippet}
		</ConfirmDialog>
	</div>
{/snippet}

<PageHeader title={config.label} description="Kode dibuat otomatis oleh sistem.">
	{#snippet actions()}
		<Button href="/admin/master/{data.entity}/baru"><Plus /> Tambah {noun}</Button>
	{/snippet}
</PageHeader>

{#key data.entity}
	<DataTable
		rows={data.items.data}
		meta={data.items.meta}
		{columns}
		rowKey={(r: MasterItem) => r.id}
		caption="Daftar {noun}"
		searchPlaceholder="Cari nama atau kode…"
		emptyTitle="Belum ada {noun}"
	/>
{/key}
