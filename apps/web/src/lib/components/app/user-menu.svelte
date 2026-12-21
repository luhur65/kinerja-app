<script lang="ts">
	import { ROLE_LABEL, type AuthUser } from '@kinerja/shared';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import LogOut from '@lucide/svelte/icons/log-out';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';

	let { user }: { user: AuthUser } = $props();

	const displayName = $derived(user.nama ?? user.kodePegawai);
	const initials = $derived(
		displayName
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]?.toUpperCase() ?? '')
			.join('') || '?'
	);

	let logoutForm: HTMLFormElement | undefined = $state();
</script>

<form method="POST" action="/logout" bind:this={logoutForm} class="hidden"></form>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
		data-testid="user-menu"
	>
		<Avatar.Root class="size-8">
			<Avatar.Fallback class="text-xs">{initials}</Avatar.Fallback>
		</Avatar.Root>
		<span class="hidden min-w-0 flex-col sm:flex">
			<span class="truncate font-medium" data-testid="user-name">{displayName}</span>
			<span class="truncate text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
		</span>
		<ChevronsUpDown class="hidden size-4 text-muted-foreground sm:block" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56">
		<DropdownMenu.Label class="font-normal">
			<div class="font-medium">{displayName}</div>
			<div class="text-xs text-muted-foreground">
				{ROLE_LABEL[user.role]} · {user.kodePegawai}
			</div>
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href="/ganti-password" {...props}><KeyRound /> Ganti password</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item variant="destructive" onSelect={() => logoutForm?.requestSubmit()}>
			<LogOut /> Keluar
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
