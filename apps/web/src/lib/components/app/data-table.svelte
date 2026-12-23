<script lang="ts" generics="T">
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { Column } from './data-table.js';
	import type { PageMeta } from '@kinerja/shared';
	import Search from '@lucide/svelte/icons/search';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { cn } from '#lib/utils.js';
	import EmptyState from './empty-state.svelte';
	import Pager from './pager.svelte';

	/**
	 * Tabel berbasis server: pencarian & filter lewat query string (form GET),
	 * paginasi lewat tautan — semua state ada di URL sehingga bisa dibagikan/di-refresh.
	 */
	let {
		rows,
		meta,
		columns,
		rowKey,
		caption,
		searchPlaceholder,
		filters,
		emptyTitle = 'Belum ada data',
		emptyDescription
	}: {
		rows: T[];
		meta: PageMeta;
		columns: Column<T>[];
		rowKey: (row: T) => string | number;
		caption: string;
		/** Tampilkan kotak cari (`?q=`) bila diisi */
		searchPlaceholder?: string;
		/** Kontrol filter tambahan di dalam form GET (gunakan atribut `name`) */
		filters?: Snippet;
		emptyTitle?: string;
		emptyDescription?: string;
	} = $props();

	const filtering = $derived(
		[...page.url.searchParams.keys()].some((k) => k !== 'page' && k !== 'pageSize')
	);
</script>

<div class="rounded-lg border bg-card">
	{#if searchPlaceholder || filters}
		<form
			method="GET"
			class="flex flex-col gap-2 border-b p-3 sm:flex-row sm:flex-wrap sm:items-center"
			data-sveltekit-reset="false"
			data-sveltekit-replacestate
			role="search"
		>
			{#if page.url.searchParams.get('pageSize')}
				<input type="hidden" name="pageSize" value={page.url.searchParams.get('pageSize')} />
			{/if}
			{#if searchPlaceholder}
				<div class="relative sm:w-72">
					<Search
						class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						name="q"
						value={page.url.searchParams.get('q') ?? ''}
						placeholder={searchPlaceholder}
						aria-label={searchPlaceholder}
						class="pl-8"
					/>
				</div>
			{/if}
			{@render filters?.()}
			<div class="flex gap-2">
				<Button type="submit" variant="secondary">Terapkan</Button>
				{#if filtering}
					<Button variant="ghost" href={page.url.pathname}>Reset</Button>
				{/if}
			</div>
		</form>
	{/if}

	{#if rows.length === 0}
		<EmptyState
			title={filtering ? 'Tidak ada data yang cocok' : emptyTitle}
			description={filtering ? 'Coba ubah kata kunci atau filter.' : emptyDescription}
		/>
	{:else}
		<Table.Root>
			<caption class="sr-only">{caption}</caption>
			<Table.Header>
				<Table.Row>
					{#each columns as col (col.key)}
						<Table.Head class={col.class}>{col.label}</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each rows as row (rowKey(row))}
					<Table.Row>
						{#each columns as col (col.key)}
							<Table.Cell class={cn('align-top', col.class)}>
								{#if col.cell}
									{@render col.cell(row)}
								{:else}
									{col.value?.(row) ?? '-'}
								{/if}
							</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}

	<div class="border-t">
		<Pager {meta} />
	</div>
</div>
