<script lang="ts">
	import KinerjaForm from '#lib/components/app/kinerja-form.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const k = $derived(data.kinerja);
</script>

<PageHeader title="Ubah Kinerja" description={k.kode} />
<div class="max-w-3xl space-y-4">
	{#if k.status === 'ditolak'}
		<Alert.Root>
			<Alert.Title>Alasan penolakan</Alert.Title>
			<Alert.Description class="break-words whitespace-pre-line">
				{k.alasanPenolakan ?? 'Tidak ada alasan yang dicatat.'}
			</Alert.Description>
		</Alert.Root>
	{/if}
	<Card.Root>
		<Card.Content>
			<KinerjaForm
				values={form?.values ?? data.values}
				today={data.today}
				errors={form?.fields}
				message={form?.message}
				lampiran={k.lampiran}
				submitLabel={k.status === 'ditolak' ? 'Simpan & ajukan ulang' : 'Simpan'}
				cancelHref="/pegawai/kinerja/{k.kode}"
			/>
		</Card.Content>
	</Card.Root>
</div>
