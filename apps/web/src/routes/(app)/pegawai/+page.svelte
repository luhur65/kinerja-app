<script lang="ts">
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	title="Dashboard Pegawai"
	description="Selamat datang, {data.user.nama ?? data.user.kodePegawai}."
/>

<Card.Root>
	<Card.Content>
		<EmptyState
			title="Belum ada ringkasan"
			description="Ringkasan kinerja bulan ini & evaluasi terbaru hadir setelah modul kinerja (Fase 6)."
		/>
	</Card.Content>
</Card.Root>
