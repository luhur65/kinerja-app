<script lang="ts">
	import { enhance } from '$app/forms';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { Snippet } from 'svelte';

	/**
	 * Konfirmasi sebelum menjalankan form action (mis. hapus).
	 * `trigger` menerima props yang wajib di-spread ke tombol pemicu.
	 */
	let {
		title,
		description,
		action,
		fields = {},
		confirmLabel = 'Ya, lanjutkan',
		destructive = false,
		trigger
	}: {
		title: string;
		description: string;
		action: string;
		fields?: Record<string, string>;
		confirmLabel?: string;
		destructive?: boolean;
		trigger: Snippet<[{ props: Record<string, unknown> }]>;
	} = $props();

	let open = $state(false);
	let submitting = $state(false);
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Trigger>
		{#snippet child({ props })}
			{@render trigger({ props: props as Record<string, unknown> })}
		{/snippet}
	</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="POST"
			{action}
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update();
					submitting = false;
					open = false;
				};
			}}
		>
			{#each Object.entries(fields) as [name, value] (name)}
				<input type="hidden" {name} {value} />
			{/each}
			<AlertDialog.Footer>
				<AlertDialog.Cancel type="button" disabled={submitting}>Batal</AlertDialog.Cancel>
				<Button
					type="submit"
					variant={destructive ? 'destructive' : 'default'}
					disabled={submitting || !open}
				>
					{submitting ? 'Memproses…' : confirmLabel}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
