<script lang="ts">
	import { APP_NAME, ROLE_LABEL } from '@kinerja/shared';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const displayName = $derived(data.user.nama ?? data.user.kodePegawai);
</script>

<div class="min-h-svh bg-muted/40">
	<header class="border-b bg-background">
		<div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
			<span class="font-semibold">{APP_NAME}</span>
			<div class="flex items-center gap-2 text-sm">
				<span class="hidden sm:inline" data-testid="user-name">{displayName}</span>
				<Badge variant="secondary">{ROLE_LABEL[data.user.role]}</Badge>
				{#if !data.user.mustChangePassword}
					<Button variant="ghost" size="sm" href="/ganti-password">Ganti password</Button>
				{/if}
				<form method="POST" action="/logout">
					<Button type="submit" variant="outline" size="sm">Keluar</Button>
				</form>
			</div>
		</div>
	</header>
	<main class="mx-auto max-w-6xl p-4">
		{@render children()}
	</main>
</div>
