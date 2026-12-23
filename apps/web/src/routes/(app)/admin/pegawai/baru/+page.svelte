<script lang="ts">
	import KredensialCard from '#lib/components/app/kredensial-card.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PegawaiForm from '#lib/components/app/pegawai-form.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const created = $derived(form && 'created' in form ? form.created : null);
	const failed = $derived(form && 'values' in form ? form : null);
</script>

{#if created}
	<PageHeader title="Pegawai ditambahkan" />
	<KredensialCard nama={created.nama} kredensial={created} />
	<div class="mt-4 flex gap-2 print:hidden">
		<Button href="/admin/pegawai/{created.id}">Lihat data & unggah foto</Button>
		<Button variant="outline" href="/admin/pegawai">Ke daftar pegawai</Button>
	</div>
{:else}
	<PageHeader title="Tambah Pegawai" description="Akun login dibuat otomatis." />
	<Card.Root class="max-w-3xl">
		<Card.Content>
			<PegawaiForm
				opsi={data.opsi}
				values={failed?.values ?? { role: 'pegawai' }}
				errors={failed?.fields}
				message={failed?.message}
			/>
		</Card.Content>
	</Card.Root>
{/if}
