<script lang="ts">
	import { page } from '$app/state';
	import { APP_NAME } from '@kinerja/shared';
	import AppSidebar from '#lib/components/app/app-sidebar.svelte';
	import UserMenu from '#lib/components/app/user-menu.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { findNav } from '#lib/nav.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Selama wajib ganti password, sembunyikan menu aplikasi
	const restricted = $derived(data.user.mustChangePassword);
	const crumb = $derived(findNav(data.user.role, page.url.pathname));
</script>

{#if restricted}
	<div class="min-h-svh bg-muted/40">
		<header class="border-b bg-background">
			<div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
				<span class="font-semibold">{APP_NAME}</span>
				<UserMenu user={data.user} />
			</div>
		</header>
		<main class="mx-auto max-w-6xl p-4">
			{@render children()}
		</main>
	</div>
{:else}
	<Sidebar.Provider>
		<AppSidebar role={data.user.role} />
		<Sidebar.Inset>
			<header
				class="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3"
			>
				<Sidebar.Trigger aria-label="Buka/tutup menu" />
				<Separator orientation="vertical" class="mr-1 data-[orientation=vertical]:h-4" />
				<Breadcrumb.Root class="min-w-0 flex-1">
					<Breadcrumb.List>
						{#if crumb && !crumb.item.exact}
							<Breadcrumb.Item class="hidden md:block">{crumb.group.label}</Breadcrumb.Item>
							<Breadcrumb.Separator class="hidden md:block" />
						{/if}
						<Breadcrumb.Item>
							<Breadcrumb.Page class="truncate">{crumb?.item.title ?? APP_NAME}</Breadcrumb.Page>
						</Breadcrumb.Item>
					</Breadcrumb.List>
				</Breadcrumb.Root>
				<UserMenu user={data.user} />
			</header>
			<main class="flex-1 p-4 md:p-6">
				{@render children()}
			</main>
		</Sidebar.Inset>
	</Sidebar.Provider>
{/if}
