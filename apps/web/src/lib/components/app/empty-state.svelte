<script lang="ts">
	import Inbox from '@lucide/svelte/icons/inbox';
	import type { Snippet } from 'svelte';

	let {
		title = 'Belum ada data',
		description,
		action
	}: { title?: string; description?: string; action?: Snippet } = $props();
</script>

<div class="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
	<Inbox class="size-10 text-muted-foreground/60" aria-hidden="true" />
	<p class="font-medium">{title}</p>
	{#if description}<p class="max-w-sm text-sm text-muted-foreground">{description}</p>{/if}
	{#if action}<div class="mt-2">{@render action()}</div>{/if}
</div>
