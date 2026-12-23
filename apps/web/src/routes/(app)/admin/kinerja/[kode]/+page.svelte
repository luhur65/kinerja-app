<script lang="ts">
	import { enhance } from '$app/forms';
	import { ALASAN_MAX, isKinerjaEvaluable } from '@kinerja/shared';
	import Check from '@lucide/svelte/icons/check';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Star from '@lucide/svelte/icons/star';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import ConfirmDialog from '#lib/components/app/confirm-dialog.svelte';
	import EvaluasiCard from '#lib/components/app/evaluasi-card.svelte';
	import FormField from '#lib/components/app/form-field.svelte';
	import KinerjaDetail from '#lib/components/app/kinerja-detail.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const k = $derived(data.kinerja);
	let submitting = $state(false);
</script>

<PageHeader title="Detail Kinerja" description={k.kode}>
	{#snippet actions()}
		<Button variant="outline" href="/admin/kinerja">Kembali</Button>
		<ConfirmDialog
			title="Hapus kinerja?"
			description="{k.kode} milik {k.pegawai
				.nama} beserta lampiran dan evaluasinya akan dihapus permanen. Jika hanya perlu perbaikan, tolak saja."
			action="?/hapus"
			confirmLabel="Ya, hapus"
			destructive
		>
			{#snippet trigger({ props })}
				<Button {...props} variant="destructive"><Trash2 /> Hapus</Button>
			{/snippet}
		</ConfirmDialog>
	{/snippet}
</PageHeader>

<div class="max-w-3xl space-y-6">
	<Card.Root>
		<Card.Content class="flex flex-wrap items-center justify-between gap-2">
			<div>
				<a href="/admin/pegawai/{k.pegawai.id}" class="font-medium hover:underline">
					{k.pegawai.nama}
				</a>
				<p class="font-mono text-xs text-muted-foreground">{k.pegawai.nip}</p>
			</div>
			<p class="text-sm text-muted-foreground">{k.pegawai.wilayahBinaan ?? 'Tanpa wilayah'}</p>
		</Card.Content>
	</Card.Root>

	<KinerjaDetail
		kinerja={k}
		lampiranHref="/api/v1/kinerja/{k.kode}/lampiran"
		verifier={k.verifier}
	/>

	{#if k.status === 'menunggu'}
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Verifikasi</h2></Card.Title>
				<Card.Description>
					Kinerja yang diterima terkunci. Kinerja yang ditolak bisa diperbaiki pegawai lalu diajukan
					ulang.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-6">
				<ConfirmDialog
					title="Terima kinerja?"
					description="{k.kode} milik {k.pegawai
						.nama} akan terkunci. Keputusan ini tidak bisa dibatalkan."
					action="?/terima"
					fields={{ versi: k.versi }}
					confirmLabel="Ya, terima"
				>
					{#snippet trigger({ props })}
						<Button {...props}><Check /> Terima</Button>
					{/snippet}
				</ConfirmDialog>

				<form
					method="POST"
					action="?/tolak"
					class="space-y-3 border-t pt-4"
					use:enhance={() => {
						submitting = true;
						return async ({ update }) => {
							await update({ reset: false });
							submitting = false;
						};
					}}
				>
					<input type="hidden" name="versi" value={k.versi} />
					<FormField id="alasan" label="Alasan penolakan" error={form?.error} required>
						{#snippet children({ describedBy, invalid })}
							<Textarea
								id="alasan"
								name="alasan"
								rows={3}
								required
								maxlength={ALASAN_MAX}
								placeholder="Jelaskan apa yang perlu diperbaiki"
								value={form?.alasan ?? ''}
								aria-describedby={describedBy}
								aria-invalid={invalid ? 'true' : undefined}
							/>
						{/snippet}
					</FormField>
					<Button type="submit" variant="destructive" disabled={submitting}>
						<X />
						{submitting ? 'Memproses…' : 'Tolak'}
					</Button>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if k.evaluasi}
		<EvaluasiCard evaluasi={k.evaluasi} evaluator={k.evaluator}>
			{#snippet actions()}
				<Button variant="secondary" href="/admin/kinerja/{k.kode}/evaluasi">
					<Pencil /> Ubah evaluasi
				</Button>
				<ConfirmDialog
					title="Hapus evaluasi?"
					description="Evaluasi {k.evaluasi
						?.kode} akan dihapus permanen. Status kinerja tidak berubah."
					action="?/hapusEvaluasi"
					confirmLabel="Ya, hapus"
					destructive
				>
					{#snippet trigger({ props })}
						<Button {...props} variant="outline">Hapus evaluasi</Button>
					{/snippet}
				</ConfirmDialog>
			{/snippet}
		</EvaluasiCard>
	{:else if isKinerjaEvaluable(k.status)}
		<Card.Root>
			<Card.Content class="flex flex-wrap items-center justify-between gap-3">
				<p class="text-sm text-muted-foreground">Kinerja ini belum dievaluasi.</p>
				<Button href="/admin/kinerja/{k.kode}/evaluasi"><Star /> Beri evaluasi</Button>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
