<script lang="ts">
	import { isKinerjaEditableByPegawai } from '@kinerja/shared';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import ConfirmDialog from '#lib/components/app/confirm-dialog.svelte';
	import EvaluasiCard from '#lib/components/app/evaluasi-card.svelte';
	import KinerjaDetail from '#lib/components/app/kinerja-detail.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const k = $derived(data.kinerja);
	const editable = $derived(isKinerjaEditableByPegawai(k.status));
</script>

<PageHeader title="Detail Kinerja" description={k.kode}>
	{#snippet actions()}
		<Button variant="outline" href="/pegawai/kinerja">Kembali</Button>
		{#if editable}
			<Button variant="secondary" href="/pegawai/kinerja/{k.kode}/ubah">
				<Pencil />
				{k.status === 'ditolak' ? 'Perbaiki & ajukan ulang' : 'Ubah'}
			</Button>
			<ConfirmDialog
				title="Hapus kinerja?"
				description="{k.kode} beserta lampirannya akan dihapus permanen."
				action="?/hapus"
				confirmLabel="Ya, hapus"
				destructive
			>
				{#snippet trigger({ props })}
					<Button {...props} variant="destructive"><Trash2 /> Hapus</Button>
				{/snippet}
			</ConfirmDialog>
		{/if}
	{/snippet}
</PageHeader>

<div class="max-w-3xl space-y-6">
	<KinerjaDetail kinerja={k} lampiranHref="/api/v1/me/kinerja/{k.kode}/lampiran" />
	{#if k.evaluasi}<EvaluasiCard evaluasi={k.evaluasi} />{/if}
</div>
