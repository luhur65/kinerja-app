<script lang="ts">
	import { page } from '$app/state';
	import { APP_NAME, type Role } from '@kinerja/shared';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { NAV, findNav } from '#lib/nav.js';

	let { role }: { role: Role } = $props();

	const sidebar = Sidebar.useSidebar();
	const groups = $derived(NAV[role]);
	// Hanya satu item aktif: yang paling cocok dengan alamat saat ini
	const active = $derived(findNav(role, page.url.pathname)?.item);
</script>

<Sidebar.Root collapsible="icon">
	<Sidebar.Header>
		<a
			href="/"
			class="flex items-center gap-2 rounded-md px-2 py-1.5 font-semibold"
			onclick={() => sidebar.setOpenMobile(false)}
		>
			<span
				class="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs text-primary-foreground"
				aria-hidden="true"
			>
				SK
			</span>
			<span class="truncate group-data-[collapsible=icon]:hidden">{APP_NAME}</span>
		</a>
	</Sidebar.Header>

	<Sidebar.Content>
		{#each groups as group (group.label)}
			<Sidebar.Group>
				<Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						{#each group.items as item (item.href)}
							<Sidebar.MenuItem>
								{#if item.ready}
									<Sidebar.MenuButton isActive={item === active} tooltipContent={item.title}>
										{#snippet child({ props })}
											<a
												href={item.href}
												{...props}
												type={undefined}
												aria-current={item === active ? 'page' : undefined}
												onclick={() => sidebar.setOpenMobile(false)}
											>
												<item.icon />
												<span>{item.title}</span>
											</a>
										{/snippet}
									</Sidebar.MenuButton>
								{:else}
									<Sidebar.MenuButton
										aria-disabled="true"
										tooltipContent={`${item.title} (segera hadir)`}
									>
										<item.icon />
										<span>{item.title}</span>
									</Sidebar.MenuButton>
									<Sidebar.MenuBadge class="text-[10px] text-muted-foreground">
										Segera
									</Sidebar.MenuBadge>
								{/if}
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/each}
	</Sidebar.Content>
	<Sidebar.Rail />
</Sidebar.Root>
