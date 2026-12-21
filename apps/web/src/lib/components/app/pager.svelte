<script lang="ts">
	import { page } from '$app/state';
	import { pageRangeLabel, totalPages, type PageMeta } from '@kinerja/shared';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { Button } from '#lib/components/ui/button/index.js';
	import { pageWindow, withQuery } from '#lib/url.js';

	let { meta }: { meta: PageMeta } = $props();

	const pages = $derived(totalPages(meta));
	const items = $derived(pageWindow(meta.page, pages));
	const href = (p: number) => withQuery(page.url, { page: p === 1 ? null : p });
</script>

<nav
	class="flex flex-col items-center justify-between gap-3 px-2 py-3 sm:flex-row"
	aria-label="Navigasi halaman"
>
	<p class="text-sm text-muted-foreground" data-testid="page-range">{pageRangeLabel(meta)}</p>
	{#if pages > 1}
		<div class="flex items-center gap-1">
			<Button
				variant="outline"
				size="icon-sm"
				href={meta.page > 1 ? href(meta.page - 1) : undefined}
				disabled={meta.page <= 1}
				aria-label="Halaman sebelumnya"
			>
				<ChevronLeft />
			</Button>
			{#each items as item, i (typeof item === 'number' ? item : `gap-${i}`)}
				{#if item === 'gap'}
					<span class="px-1 text-muted-foreground" aria-hidden="true">…</span>
				{:else}
					<Button
						variant={item === meta.page ? 'default' : 'ghost'}
						size="icon-sm"
						href={href(item)}
						aria-current={item === meta.page ? 'page' : undefined}
						aria-label={`Halaman ${item}`}
					>
						{item}
					</Button>
				{/if}
			{/each}
			<Button
				variant="outline"
				size="icon-sm"
				href={meta.page < pages ? href(meta.page + 1) : undefined}
				disabled={meta.page >= pages}
				aria-label="Halaman berikutnya"
			>
				<ChevronRight />
			</Button>
		</div>
	{/if}
</nav>
