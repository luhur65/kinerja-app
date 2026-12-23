<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		KINERJA_MAX,
		LAMPIRAN_ACCEPT,
		LAMPIRAN_MAX_BYTES,
		type KinerjaInput
	} from '@kinerja/shared';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import FormField from './form-field.svelte';

	let {
		values,
		today,
		errors = {},
		message,
		lampiran = null,
		submitLabel = 'Simpan',
		cancelHref
	}: {
		values: KinerjaInput;
		/** Tanggal hari ini (WIB) dari server, batas atas input tanggal */
		today: string;
		errors?: Record<string, string>;
		message?: string;
		/** Jenis lampiran yang sudah ada, mis. `pdf` */
		lampiran?: string | null;
		submitLabel?: string;
		cancelHref: string;
	} = $props();

	let submitting = $state(false);
	let tooBig = $state(false);
	const lampiranError = $derived(tooBig ? 'Ukuran lampiran maksimal 5 MB' : errors.lampiran);
</script>

{#snippet area(
	name: 'deskripsiPekerjaan' | 'hasilPekerjaan' | 'keterangan',
	label: string,
	rows: number,
	required: boolean,
	placeholder: string
)}
	<FormField id={name} {label} error={errors[name]} {required}>
		{#snippet children({ describedBy, invalid })}
			<Textarea
				id={name}
				{name}
				{rows}
				{required}
				{placeholder}
				maxlength={KINERJA_MAX[name]}
				value={values[name]}
				aria-describedby={describedBy}
				aria-invalid={invalid ? 'true' : undefined}
			/>
		{/snippet}
	</FormField>
{/snippet}

<form
	method="POST"
	enctype="multipart/form-data"
	class="space-y-4"
	use:enhance={() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	}}
>
	{#if message}
		<Alert.Root variant="destructive">
			<Alert.Description>{message}</Alert.Description>
		</Alert.Root>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2">
		<FormField id="tanggal" label="Tanggal" error={errors.tanggal} required>
			{#snippet children({ describedBy, invalid })}
				<Input
					id="tanggal"
					name="tanggal"
					type="date"
					max={today}
					required
					value={values.tanggal}
					aria-describedby={describedBy}
					aria-invalid={invalid ? 'true' : undefined}
				/>
			{/snippet}
		</FormField>
		<FormField id="waktu" label="Jam (WIB)" error={errors.waktu} required>
			{#snippet children({ describedBy, invalid })}
				<Input
					id="waktu"
					name="waktu"
					type="time"
					required
					value={values.waktu}
					aria-describedby={describedBy}
					aria-invalid={invalid ? 'true' : undefined}
				/>
			{/snippet}
		</FormField>
	</div>

	{@render area(
		'deskripsiPekerjaan',
		'Deskripsi pekerjaan',
		4,
		true,
		'Tugas atau kegiatan yang dilakukan'
	)}
	{@render area('hasilPekerjaan', 'Hasil pekerjaan', 6, true, 'Hasil atau capaian')}
	{@render area('keterangan', 'Keterangan', 3, false, 'Informasi tambahan (opsional)')}

	<FormField
		id="lampiran"
		label={lampiran ? 'Ganti lampiran' : 'Lampiran'}
		error={lampiranError}
		description="PDF, JPG, PNG, atau WebP, maks. 5 MB (opsional)"
	>
		{#snippet children({ describedBy, invalid })}
			<Input
				id="lampiran"
				name="lampiran"
				type="file"
				accept={LAMPIRAN_ACCEPT}
				aria-describedby={describedBy}
				aria-invalid={invalid ? 'true' : undefined}
				onchange={(e: Event & { currentTarget: HTMLInputElement }) => {
					tooBig = (e.currentTarget.files?.[0]?.size ?? 0) > LAMPIRAN_MAX_BYTES;
				}}
			/>
		{/snippet}
	</FormField>
	{#if lampiran}
		<label class="flex items-center gap-2 text-sm">
			<input type="checkbox" name="hapusLampiran" value="ya" class="size-4" />
			Hapus lampiran yang ada ({lampiran.toUpperCase()})
		</label>
	{/if}

	<div class="flex gap-2 pt-2">
		<Button type="submit" disabled={submitting || tooBig}>
			{submitting ? 'Menyimpan…' : submitLabel}
		</Button>
		<Button variant="outline" href={cancelHref}>Batal</Button>
	</div>
</form>
