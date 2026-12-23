<script lang="ts">
	import { MASTER_CONFIG } from '@kinerja/shared';
	import MasterForm from '#lib/components/app/master-form.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageHeader title="Tambah {MASTER_CONFIG[data.entity].label}" />
<MasterForm
	entity={data.entity}
	values={form?.values}
	message={form?.message}
	errors={form?.fields}
/>
