<script lang="ts">
	import { enhance } from '$app/forms';
	import { PASSWORD_MIN_LENGTH } from '@kinerja/shared';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);

	const fields = [
		{ name: 'oldPassword', label: 'Password lama', autocomplete: 'current-password' },
		{ name: 'newPassword', label: 'Password baru', autocomplete: 'new-password' },
		{ name: 'confirmPassword', label: 'Ulangi password baru', autocomplete: 'new-password' }
	] as const;
</script>

<svelte:head><title>Ganti Password · SIFO Kinerja</title></svelte:head>

<div class="flex justify-center">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title><h1 class="text-lg font-semibold">Ganti Password</h1></Card.Title>
			<Card.Description>
				{#if data.user.mustChangePassword}
					Anda masih memakai password sementara. Buat password baru sebelum melanjutkan.
				{:else}
					Password baru minimal {PASSWORD_MIN_LENGTH} karakter. Sesi di perangkat lain akan dikeluarkan.
				{/if}
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<form
				method="POST"
				class="space-y-4"
				use:enhance={() => {
					submitting = true;
					return async ({ update, formElement, result }) => {
						await update();
						// Jangan biarkan password tertinggal di form setelah gagal
						if (result.type !== 'redirect') formElement.reset();
						submitting = false;
					};
				}}
			>
				{#if form?.message}
					<Alert.Root variant="destructive">
						<Alert.Description>{form.message}</Alert.Description>
					</Alert.Root>
				{/if}

				{#each fields as field (field.name)}
					<div class="space-y-2">
						<Label for={field.name}>{field.label}</Label>
						<Input
							id={field.name}
							name={field.name}
							type="password"
							autocomplete={field.autocomplete}
							minlength={field.name === 'oldPassword' ? undefined : PASSWORD_MIN_LENGTH}
							required
							aria-invalid={form?.fields?.[field.name] ? 'true' : undefined}
						/>
						{#if form?.fields?.[field.name]}
							<p class="text-sm text-destructive">{form.fields[field.name]}</p>
						{/if}
					</div>
				{/each}

				<Button type="submit" class="w-full" disabled={submitting}>
					{submitting ? 'Menyimpan…' : 'Simpan password baru'}
				</Button>
			</form>
		</Card.Content>
	</Card.Root>
</div>
