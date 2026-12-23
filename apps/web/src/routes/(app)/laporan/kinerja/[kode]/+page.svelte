<script lang="ts">
	import EvaluasiCard from '#lib/components/app/evaluasi-card.svelte';
	import KinerjaDetail from '#lib/components/app/kinerja-detail.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const k = $derived(data.kinerja);
</script>

<PageHeader title={k.pegawai.nama} description="{k.pegawai.nip} · {k.kode}">
	{#snippet actions()}
		<Button variant="outline" href="/laporan">Kembali</Button>
		{#if data.user.role === 'admin'}
			<Button variant="secondary" href="/admin/kinerja/{k.kode}">Kelola</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="max-w-3xl space-y-6">
	<KinerjaDetail
		kinerja={k}
		lampiranHref="/api/v1/kinerja/{k.kode}/lampiran"
		verifier={k.verifier}
	/>
	{#if k.evaluasi}<EvaluasiCard evaluasi={k.evaluasi} evaluator={k.evaluator} />{/if}
</div>
