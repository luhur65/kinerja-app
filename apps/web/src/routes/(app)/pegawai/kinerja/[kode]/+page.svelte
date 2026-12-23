<script lang="ts">
	import {
		PREDIKAT_LABEL,
		formatTanggal,
		formatTanggalWaktu,
		isKinerjaEditableByPegawai
	} from '@kinerja/shared';
	import Paperclip from '@lucide/svelte/icons/paperclip';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import ConfirmDialog from '#lib/components/app/confirm-dialog.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const k = $derived(data.kinerja);
	const editable = $derived(isKinerjaEditableByPegawai(k.status));
</script>

{#snippet teks(label: string, value: string | null)}
	<div>
		<dt class="text-sm text-muted-foreground">{label}</dt>
		<dd class="break-words whitespace-pre-line">{value ?? '-'}</dd>
	</div>
{/snippet}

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
	{#if k.status === 'ditolak'}
		<Alert.Root variant="destructive">
			<Alert.Title>Kinerja ditolak</Alert.Title>
			<Alert.Description class="break-words whitespace-pre-line">
				{k.alasanPenolakan ?? 'Tidak ada alasan yang dicatat.'}
			</Alert.Description>
		</Alert.Root>
	{/if}

	<Card.Root>
		<Card.Content class="space-y-5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="font-medium">{formatTanggalWaktu(k.tanggal)}</span>
				<StatusBadge status={k.status} />
			</div>
			<dl class="space-y-4">
				{@render teks('Deskripsi pekerjaan', k.deskripsiPekerjaan)}
				{@render teks('Hasil pekerjaan', k.hasilPekerjaan)}
				{@render teks('Keterangan', k.keterangan)}
				<div>
					<dt class="text-sm text-muted-foreground">Lampiran</dt>
					<dd>
						{#if k.lampiran}
							<a
								href="/api/v1/me/kinerja/{k.kode}/lampiran"
								target="_blank"
								rel="noopener"
								class="inline-flex items-center gap-1 underline"
								data-sveltekit-preload-data="off"
							>
								<Paperclip class="size-4" /> Buka lampiran ({k.lampiran.toUpperCase()})
							</a>
						{:else}-{/if}
					</dd>
				</div>
			</dl>
			{#if k.verifiedAt}
				<p class="text-sm text-muted-foreground">
					Diverifikasi {formatTanggalWaktu(k.verifiedAt)}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>

	{#if k.evaluasi}
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Evaluasi</h2></Card.Title>
				<Card.Description>{k.evaluasi.kode} · {formatTanggal(k.evaluasi.tanggal)}</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4">
				<Badge variant="secondary">{PREDIKAT_LABEL[k.evaluasi.predikat]}</Badge>
				<dl class="space-y-4">
					{@render teks('Hasil evaluasi', k.evaluasi.hasilEvaluasi)}
					{@render teks('Keterangan', k.evaluasi.keterangan)}
				</dl>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
