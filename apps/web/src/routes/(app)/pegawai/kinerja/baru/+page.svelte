<script lang="ts">
	import KinerjaForm from '#lib/components/app/kinerja-form.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const kosong = $derived({
		...data.now,
		deskripsiPekerjaan: '',
		hasilPekerjaan: '',
		keterangan: ''
	});
</script>

<PageHeader title="Input Kinerja" description="Catat pekerjaan yang sudah dilakukan." />
<Card.Root class="max-w-3xl">
	<Card.Content>
		<KinerjaForm
			values={form?.values ?? kosong}
			today={data.now.tanggal}
			errors={form?.fields}
			message={form?.message}
			cancelHref="/pegawai/kinerja"
		/>
	</Card.Content>
</Card.Root>
