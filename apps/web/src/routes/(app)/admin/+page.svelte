<script lang="ts">
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	title="Dashboard Admin"
	description="Selamat datang, {data.user.nama ?? data.user.kodePegawai}."
/>

<Card.Root>
	<Card.Content>
		<EmptyState
			title="Belum ada ringkasan"
			description="Ringkasan statistik (pegawai aktif, kinerja menunggu verifikasi, dll.) hadir di Fase 9."
		/>
	</Card.Content>
</Card.Root>
