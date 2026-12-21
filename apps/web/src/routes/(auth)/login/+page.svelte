<script lang="ts">
	import { enhance } from '$app/forms';
	import { APP_NAME } from '@kinerja/shared';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
</script>

<svelte:head><title>Masuk · {APP_NAME}</title></svelte:head>

<main class="flex min-h-svh items-center justify-center bg-muted/40 p-4">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<Card.Title><h1 class="text-xl font-semibold">{APP_NAME}</h1></Card.Title>
			<Card.Description>Masuk dengan kode pegawai (NIP) dan password Anda.</Card.Description>
		</Card.Header>
		<Card.Content>
			<form
				method="POST"
				class="space-y-4"
				use:enhance={() => {
					submitting = true;
					return async ({ update, formElement }) => {
						await update({ reset: false });
						// Pertahankan kode pegawai, kosongkan password setelah gagal
						const pw = formElement.elements.namedItem('password');
						if (pw instanceof HTMLInputElement) pw.value = '';
						submitting = false;
					};
				}}
			>
				{#if form?.message}
					<Alert.Root variant="destructive" data-testid="login-error">
						<Alert.Description>{form.message}</Alert.Description>
					</Alert.Root>
				{/if}

				<div class="space-y-2">
					<Label for="kodePegawai">Kode pegawai</Label>
					<Input
						id="kodePegawai"
						name="kodePegawai"
						autocomplete="username"
						inputmode="text"
						required
						value={form?.kodePegawai ?? ''}
						aria-invalid={form?.fields?.kodePegawai ? 'true' : undefined}
					/>
					{#if form?.fields?.kodePegawai}
						<p class="text-sm text-destructive">{form.fields.kodePegawai}</p>
					{/if}
				</div>

				<div class="space-y-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						name="password"
						type="password"
						autocomplete="current-password"
						required
						aria-invalid={form?.fields?.password ? 'true' : undefined}
					/>
					{#if form?.fields?.password}
						<p class="text-sm text-destructive">{form.fields.password}</p>
					{/if}
				</div>

				<Button type="submit" class="w-full" disabled={submitting}>
					{submitting ? 'Memproses…' : 'Masuk'}
				</Button>
			</form>
		</Card.Content>
		<Card.Footer>
			<p class="text-xs text-muted-foreground">
				Lupa password? Hubungi admin untuk reset password.
			</p>
		</Card.Footer>
	</Card.Root>
</main>
