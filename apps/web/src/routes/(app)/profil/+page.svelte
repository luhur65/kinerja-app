<script lang="ts">
	import { enhance } from '$app/forms';
	import { JENIS_KELAMIN_LABEL, formatTanggal } from '@kinerja/shared';
	import FormField from '#lib/components/app/form-field.svelte';
	import FotoForm from '#lib/components/app/foto-form.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);

	const p = $derived(data.pegawai);
	const failed = $derived(form && 'simpan' in form ? form.simpan : null);
	const fotoError = $derived(form && 'foto' in form ? form.foto?.foto : undefined);

	const rows = $derived([
		['NIP', p.nip],
		['Jabatan', p.jabatan?.nama],
		['Pangkat', p.pangkat?.nama],
		['Golongan', p.golongan?.nama],
		['Wilayah binaan', p.wilayahBinaan?.nama],
		['Jenis kelamin', JENIS_KELAMIN_LABEL[p.jenisKelamin]],
		[
			'Tempat, tanggal lahir',
			[p.tempatLahir, p.tanggalLahir && formatTanggal(p.tanggalLahir)].filter(Boolean).join(', ')
		],
		['Agama', p.agama],
		['Status perkawinan', p.statusPerkawinan],
		['Pendidikan terakhir', p.pendidikanTerakhir]
	] as const);
</script>

<PageHeader title="Profil Saya" description={p.nama} />

<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
	<div class="space-y-6">
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Data kepegawaian</h2></Card.Title>
				<Card.Description>Hubungi admin bila ada data yang perlu diperbaiki.</Card.Description>
			</Card.Header>
			<Card.Content>
				<dl class="grid gap-4 text-sm sm:grid-cols-2">
					{#each rows as [label, value] (label)}
						<div>
							<dt class="text-muted-foreground">{label}</dt>
							<dd class="break-words">{value || '-'}</dd>
						</div>
					{/each}
				</dl>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header><Card.Title><h2>Kontak</h2></Card.Title></Card.Header>
			<Card.Content>
				<form
					method="POST"
					action="?/simpan"
					class="space-y-4"
					use:enhance={() => {
						submitting = true;
						return async ({ update }) => {
							await update({ reset: false });
							submitting = false;
						};
					}}
				>
					<FormField id="noTelp" label="No. telepon" error={failed?.fields.noTelp}>
						{#snippet children({ describedBy, invalid })}
							<Input
								id="noTelp"
								name="noTelp"
								type="tel"
								maxlength={20}
								value={failed?.values.noTelp ?? p.noTelp ?? ''}
								aria-describedby={describedBy}
								aria-invalid={invalid ? 'true' : undefined}
							/>
						{/snippet}
					</FormField>
					<FormField id="alamat" label="Alamat" error={failed?.fields.alamat}>
						{#snippet children({ describedBy, invalid })}
							<Textarea
								id="alamat"
								name="alamat"
								rows={3}
								maxlength={500}
								value={failed?.values.alamat ?? p.alamat ?? ''}
								aria-describedby={describedBy}
								aria-invalid={invalid ? 'true' : undefined}
							/>
						{/snippet}
					</FormField>
					<Button type="submit" disabled={submitting}>
						{submitting ? 'Menyimpan…' : 'Simpan'}
					</Button>
				</form>
			</Card.Content>
		</Card.Root>
	</div>

	<Card.Root>
		<Card.Header><Card.Title><h2>Foto</h2></Card.Title></Card.Header>
		<Card.Content><FotoForm nama={p.nama} fotoUrl={p.fotoUrl} error={fotoError} /></Card.Content>
	</Card.Root>
</div>
