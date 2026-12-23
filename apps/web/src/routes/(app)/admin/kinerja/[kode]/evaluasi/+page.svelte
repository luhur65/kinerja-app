<script lang="ts">
	import { enhance } from '$app/forms';
	import { EVALUASI_MAX, PREDIKAT, PREDIKAT_LABEL } from '@kinerja/shared';
	import FormField from '#lib/components/app/form-field.svelte';
	import KinerjaDetail from '#lib/components/app/kinerja-detail.svelte';
	import NativeSelect from '#lib/components/app/native-select.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const k = $derived(data.kinerja);
	const values = $derived(form?.values ?? data.values);
	const errors = $derived<Record<string, string>>(form?.fields ?? {});
	let submitting = $state(false);
</script>

<PageHeader
	title={k.evaluasi ? 'Ubah Evaluasi' : 'Beri Evaluasi'}
	description="{k.pegawai.nama} · {k.kode}"
/>

<div class="grid items-start gap-6 lg:grid-cols-2">
	<div class="space-y-6">
		<KinerjaDetail kinerja={k} lampiranHref="/api/v1/kinerja/{k.kode}/lampiran" />
	</div>

	<Card.Root>
		<Card.Content>
			<form
				method="POST"
				class="space-y-4"
				use:enhance={() => {
					submitting = true;
					return async ({ update }) => {
						await update({ reset: false });
						submitting = false;
					};
				}}
			>
				<input type="hidden" name="mode" value={k.evaluasi ? 'ubah' : 'baru'} />
				{#if form?.message}
					<Alert.Root variant="destructive">
						<Alert.Description>{form.message}</Alert.Description>
					</Alert.Root>
				{/if}
				<div class="grid gap-4 sm:grid-cols-2">
					<FormField id="predikat" label="Predikat" error={errors.predikat} required>
						{#snippet children({ describedBy, invalid })}
							<NativeSelect
								id="predikat"
								name="predikat"
								required
								placeholder="Pilih predikat"
								options={PREDIKAT.map((p) => ({ value: p, label: PREDIKAT_LABEL[p] }))}
								value={values.predikat}
								aria-describedby={describedBy}
								aria-invalid={invalid ? 'true' : undefined}
							/>
						{/snippet}
					</FormField>
					<FormField id="tanggal" label="Tanggal evaluasi" error={errors.tanggal} required>
						{#snippet children({ describedBy, invalid })}
							<Input
								id="tanggal"
								name="tanggal"
								type="date"
								max={data.today}
								required
								value={values.tanggal}
								aria-describedby={describedBy}
								aria-invalid={invalid ? 'true' : undefined}
							/>
						{/snippet}
					</FormField>
				</div>
				<FormField id="hasilEvaluasi" label="Hasil evaluasi" error={errors.hasilEvaluasi} required>
					{#snippet children({ describedBy, invalid })}
						<Textarea
							id="hasilEvaluasi"
							name="hasilEvaluasi"
							rows={6}
							required
							maxlength={EVALUASI_MAX.hasilEvaluasi}
							value={values.hasilEvaluasi}
							aria-describedby={describedBy}
							aria-invalid={invalid ? 'true' : undefined}
						/>
					{/snippet}
				</FormField>
				<FormField id="keterangan" label="Keterangan" error={errors.keterangan}>
					{#snippet children({ describedBy, invalid })}
						<Textarea
							id="keterangan"
							name="keterangan"
							rows={3}
							maxlength={EVALUASI_MAX.keterangan}
							placeholder="Opsional"
							value={values.keterangan}
							aria-describedby={describedBy}
							aria-invalid={invalid ? 'true' : undefined}
						/>
					{/snippet}
				</FormField>
				<div class="flex gap-2 pt-2">
					<Button type="submit" disabled={submitting}>
						{submitting ? 'Menyimpan…' : 'Simpan evaluasi'}
					</Button>
					<Button variant="outline" href="/admin/kinerja/{k.kode}">Batal</Button>
				</div>
			</form>
		</Card.Content>
	</Card.Root>
</div>
