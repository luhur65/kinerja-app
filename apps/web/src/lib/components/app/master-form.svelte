<script lang="ts">
	import { enhance } from '$app/forms';
	import { MASTER_CONFIG, type MasterEntity } from '@kinerja/shared';
	import FormField from './form-field.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	interface Values {
		nama: string;
		kecamatan?: string | null;
		kabupaten?: string | null;
		kodePos?: string | null;
	}

	let {
		entity,
		values,
		message,
		errors = {}
	}: {
		entity: MasterEntity;
		values?: Values;
		message?: string;
		errors?: Record<string, string>;
	} = $props();

	const config = $derived(MASTER_CONFIG[entity]);
	let submitting = $state(false);
</script>

<Card.Root class="max-w-xl">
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
			{#if message && Object.keys(errors).length === 0}
				<Alert.Root variant="destructive">
					<Alert.Description>{message}</Alert.Description>
				</Alert.Root>
			{/if}

			<FormField id="nama" label="Nama {config.label.toLowerCase()}" error={errors.nama} required>
				{#snippet children({ describedBy, invalid })}
					<Input
						id="nama"
						name="nama"
						value={values?.nama ?? ''}
						maxlength={config.namaMax}
						required
						aria-describedby={describedBy}
						aria-invalid={invalid ? 'true' : undefined}
					/>
				{/snippet}
			</FormField>

			{#if config.hasRegion}
				<FormField id="kecamatan" label="Kecamatan" error={errors.kecamatan}>
					{#snippet children({ describedBy, invalid })}
						<Input
							id="kecamatan"
							name="kecamatan"
							value={values?.kecamatan ?? ''}
							maxlength={100}
							aria-describedby={describedBy}
							aria-invalid={invalid ? 'true' : undefined}
						/>
					{/snippet}
				</FormField>
				<FormField id="kabupaten" label="Kabupaten" error={errors.kabupaten}>
					{#snippet children({ describedBy, invalid })}
						<Input
							id="kabupaten"
							name="kabupaten"
							value={values?.kabupaten ?? ''}
							maxlength={100}
							aria-describedby={describedBy}
							aria-invalid={invalid ? 'true' : undefined}
						/>
					{/snippet}
				</FormField>
				<FormField id="kodePos" label="Kode pos" error={errors.kodePos} description="5 angka">
					{#snippet children({ describedBy, invalid })}
						<Input
							id="kodePos"
							name="kodePos"
							value={values?.kodePos ?? ''}
							inputmode="numeric"
							maxlength={5}
							aria-describedby={describedBy}
							aria-invalid={invalid ? 'true' : undefined}
						/>
					{/snippet}
				</FormField>
			{/if}

			<div class="flex gap-2 pt-2">
				<Button type="submit" disabled={submitting}>
					{submitting ? 'Menyimpan…' : 'Simpan'}
				</Button>
				<Button variant="outline" href="/admin/master/{entity}">Batal</Button>
			</div>
		</form>
	</Card.Content>
</Card.Root>
