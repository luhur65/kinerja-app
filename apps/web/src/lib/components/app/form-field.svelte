<script lang="ts">
	import { Label } from '#lib/components/ui/label/index.js';
	import type { Snippet } from 'svelte';

	/**
	 * Pembungkus field form: label, kontrol (children), deskripsi & pesan error.
	 * Kontrol di dalamnya sebaiknya memakai `id={id}` dan `aria-describedby={describedBy}`.
	 */
	let {
		id,
		label,
		error,
		description,
		required = false,
		children
	}: {
		id: string;
		label: string;
		error?: string | null;
		description?: string;
		required?: boolean;
		children: Snippet<[{ describedBy: string | undefined; invalid: boolean }]>;
	} = $props();

	const describedBy = $derived(
		[description ? `${id}-desc` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
			undefined
	);
</script>

<div class="space-y-2">
	<Label for={id}>
		{label}
		{#if required}<span class="text-destructive" aria-hidden="true">*</span>{/if}
	</Label>
	{@render children({ describedBy, invalid: Boolean(error) })}
	{#if description}
		<p id="{id}-desc" class="text-xs text-muted-foreground">{description}</p>
	{/if}
	{#if error}
		<p id="{id}-error" class="text-sm text-destructive" role="alert">{error}</p>
	{/if}
</div>
