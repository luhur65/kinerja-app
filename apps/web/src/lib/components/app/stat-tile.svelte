<script lang="ts">
	import { formatAngka } from '@kinerja/shared';
	import type { Component } from 'svelte';

	let {
		label,
		value,
		href,
		icon: Icon,
		note
	}: { label: string; value: number; href: string; icon: Component; note?: string } = $props();
</script>

<a
	{href}
	class="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
>
	<span class="flex items-center justify-between gap-2 text-sm text-muted-foreground">
		{label}
		<Icon class="size-4 shrink-0" aria-hidden="true" />
	</span>
	<span class="mt-1 block text-3xl font-semibold">{formatAngka(value)}</span>
	{#if note}<span class="block text-xs text-muted-foreground">{note}</span>{/if}
</a>
