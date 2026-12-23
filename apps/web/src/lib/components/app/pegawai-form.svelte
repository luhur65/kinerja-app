<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		AGAMA,
		JENIS_KELAMIN,
		JENIS_KELAMIN_LABEL,
		PENDIDIKAN,
		ROLE_LABEL,
		ROLE_PEGAWAI,
		STATUS_PERKAWINAN,
		type OpsiPegawai,
		type PegawaiInput,
		type RefItem
	} from '@kinerja/shared';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import FormField from './form-field.svelte';
	import NativeSelect from './native-select.svelte';

	type Field = keyof PegawaiInput;

	let {
		opsi,
		values,
		errors = {},
		message,
		action,
		submitLabel = 'Simpan'
	}: {
		opsi: OpsiPegawai;
		values: Partial<PegawaiInput>;
		errors?: Record<string, string>;
		message?: string;
		action?: string;
		submitLabel?: string;
	} = $props();

	let submitting = $state(false);

	const plain = (items: readonly string[]) => items.map((v) => ({ value: v, label: v }));
	const refs = (items: RefItem[]) => items.map((r) => ({ value: String(r.id), label: r.nama }));
</script>

{#snippet text(name: Field, label: string, attrs: HTMLInputAttributes, description?: string)}
	<FormField
		id={name}
		{label}
		error={errors[name]}
		{description}
		required={Boolean(attrs.required)}
	>
		{#snippet children({ describedBy, invalid })}
			<Input
				id={name}
				{name}
				value={values[name] ?? ''}
				aria-describedby={describedBy}
				aria-invalid={invalid ? 'true' : undefined}
				type={attrs.type === 'date' ? 'date' : attrs.type === 'tel' ? 'tel' : 'text'}
				inputmode={attrs.inputmode}
				maxlength={attrs.maxlength}
				required={attrs.required}
			/>
		{/snippet}
	</FormField>
{/snippet}

{#snippet select(
	name: Field,
	label: string,
	options: { value: string; label: string }[],
	required = false
)}
	<FormField id={name} {label} error={errors[name]} {required}>
		{#snippet children({ describedBy, invalid })}
			<NativeSelect
				id={name}
				{name}
				{options}
				{required}
				placeholder="— Pilih —"
				value={values[name] ?? ''}
				aria-describedby={describedBy}
				aria-invalid={invalid ? 'true' : undefined}
			/>
		{/snippet}
	</FormField>
{/snippet}

<form
	method="POST"
	{action}
	class="space-y-6"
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

	<fieldset class="grid gap-4 sm:grid-cols-2">
		<legend class="mb-3 font-medium">Identitas & akun</legend>
		{@render text(
			'nip',
			'NIP',
			{ required: true, inputmode: 'numeric' },
			'18 angka, sekaligus menjadi kode login'
		)}
		{@render text('nama', 'Nama lengkap', { required: true, maxlength: 150 })}
		{@render select(
			'role',
			'Peran akun',
			ROLE_PEGAWAI.map((r) => ({ value: r, label: ROLE_LABEL[r] })),
			true
		)}
		{@render select(
			'jenisKelamin',
			'Jenis kelamin',
			JENIS_KELAMIN.map((j) => ({ value: j, label: JENIS_KELAMIN_LABEL[j] })),
			true
		)}
	</fieldset>

	<fieldset class="grid gap-4 sm:grid-cols-2">
		<legend class="mb-3 font-medium">Kepegawaian</legend>
		{@render select('jabatanId', 'Jabatan', refs(opsi.jabatan))}
		{@render select('wilayahBinaanId', 'Wilayah binaan', refs(opsi.wilayahBinaan))}
		{@render select('pangkatId', 'Pangkat', refs(opsi.pangkat))}
		{@render select('golonganId', 'Golongan', refs(opsi.golongan))}
	</fieldset>

	<fieldset class="grid gap-4 sm:grid-cols-2">
		<legend class="mb-3 font-medium">Data pribadi & kontak</legend>
		{@render text('tempatLahir', 'Tempat lahir', { maxlength: 100 })}
		{@render text('tanggalLahir', 'Tanggal lahir', { type: 'date' })}
		{@render select('agama', 'Agama', plain(AGAMA))}
		{@render select('statusPerkawinan', 'Status perkawinan', plain(STATUS_PERKAWINAN))}
		{@render select('pendidikanTerakhir', 'Pendidikan terakhir', plain(PENDIDIKAN))}
		{@render text('noTelp', 'No. telepon', { type: 'tel', maxlength: 20 })}
		<div class="sm:col-span-2">
			<FormField id="alamat" label="Alamat" error={errors.alamat}>
				{#snippet children({ describedBy, invalid })}
					<Textarea
						id="alamat"
						name="alamat"
						rows={3}
						maxlength={500}
						value={values.alamat ?? ''}
						aria-describedby={describedBy}
						aria-invalid={invalid ? 'true' : undefined}
					/>
				{/snippet}
			</FormField>
		</div>
	</fieldset>

	<div class="flex gap-2">
		<Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : submitLabel}</Button>
		<Button variant="outline" href="/admin/pegawai">Kembali</Button>
	</div>
</form>
