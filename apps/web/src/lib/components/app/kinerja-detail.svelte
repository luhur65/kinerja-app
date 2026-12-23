<script lang="ts">
	import { formatTanggalWaktu, type KinerjaDetail } from '@kinerja/shared';
	import Paperclip from '@lucide/svelte/icons/paperclip';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import StatusBadge from './status-badge.svelte';
	import TeksItem from './teks-item.svelte';

	/** Isi kinerja; dipakai halaman pegawai & admin dengan endpoint lampiran masing-masing. */
	let {
		kinerja: k,
		lampiranHref,
		verifier
	}: { kinerja: KinerjaDetail; lampiranHref: string; verifier?: string | null } = $props();
</script>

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
			<TeksItem label="Deskripsi pekerjaan" value={k.deskripsiPekerjaan} />
			<TeksItem label="Hasil pekerjaan" value={k.hasilPekerjaan} />
			<TeksItem label="Keterangan" value={k.keterangan} />
			<div>
				<dt class="text-sm text-muted-foreground">Lampiran</dt>
				<dd>
					{#if k.lampiran}
						<a
							href={lampiranHref}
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
				Diverifikasi {formatTanggalWaktu(k.verifiedAt)}{verifier ? ` oleh ${verifier}` : ''}
			</p>
		{/if}
	</Card.Content>
</Card.Root>
