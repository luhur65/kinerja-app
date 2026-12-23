<script lang="ts">
	import { enhance } from '$app/forms';
	import { FOTO_ACCEPT, FOTO_MAX_BYTES } from '@kinerja/shared';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from './form-field.svelte';
	import PegawaiAvatar from './pegawai-avatar.svelte';

	let { nama, fotoUrl, error }: { nama: string; fotoUrl: string | null; error?: string } = $props();

	let submitting = $state(false);
	let tooBig = $state(false);
	const message = $derived(tooBig ? 'Ukuran foto maksimal 2 MB' : error);
</script>

<form
	method="POST"
	action="?/foto"
	enctype="multipart/form-data"
	class="space-y-4"
	use:enhance={() => {
		submitting = true;
		return async ({ update }) => {
			await update();
			submitting = false;
		};
	}}
>
	<PegawaiAvatar {nama} {fotoUrl} class="size-24 text-2xl" />
	<FormField
		id="foto"
		label="Ganti foto"
		error={message}
		description="JPG, PNG, atau WebP, maks. 2 MB"
	>
		{#snippet children({ describedBy, invalid })}
			<Input
				id="foto"
				name="foto"
				type="file"
				accept={FOTO_ACCEPT}
				required
				aria-describedby={describedBy}
				aria-invalid={invalid ? 'true' : undefined}
				onchange={(e: Event & { currentTarget: HTMLInputElement }) => {
					tooBig = (e.currentTarget.files?.[0]?.size ?? 0) > FOTO_MAX_BYTES;
				}}
			/>
		{/snippet}
	</FormField>
	<Button type="submit" variant="secondary" disabled={submitting || tooBig}>
		{submitting ? 'Mengunggah…' : 'Unggah foto'}
	</Button>
</form>
