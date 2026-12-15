<script lang="ts">
	import { APP_NAME } from '@kinerja/shared';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const apiOk = $derived(data.health.reachable);
	const dbOk = $derived(data.health.reachable && data.health.database === 'ok');
</script>

<main class="flex min-h-svh items-center justify-center bg-muted/40 p-4">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title><h1 class="text-xl font-semibold">{APP_NAME}</h1></Card.Title>
			<Card.Description>Sistem Informasi Kinerja Pegawai — UPT BP3 Wilayah IX</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-3 text-sm">
			<div class="flex items-center justify-between">
				<span>API</span>
				<Badge variant={apiOk ? 'default' : 'destructive'} data-testid="status-api">
					{apiOk ? 'Terhubung' : 'Tidak terhubung'}
				</Badge>
			</div>
			<div class="flex items-center justify-between">
				<span>Database</span>
				<Badge variant={dbOk ? 'default' : 'destructive'} data-testid="status-db">
					{dbOk ? 'Terhubung' : 'Tidak terhubung'}
				</Badge>
			</div>
			<p class="pt-2 text-muted-foreground">Fase 0 selesai — halaman login akan hadir di Fase 2.</p>
		</Card.Content>
	</Card.Root>
</main>
