<script lang="ts">
	import { MASTER_CONFIG } from '@kinerja/shared';
	import MasterForm from '#lib/components/app/master-form.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageHeader title="Ubah {MASTER_CONFIG[data.entity].label}" description={data.item.kode} />
<MasterForm
	entity={data.entity}
	values={form?.values ?? data.item}
	message={form?.message}
	errors={form?.fields}
/>
