<script lang="ts">
	import { STATUS_KINERJA_LABEL, type StatusKinerja } from '@kinerja/shared';
	import { cn } from '#lib/utils.js';

	let { status, class: className }: { status: StatusKinerja; class?: string } = $props();

	const tone: Record<StatusKinerja, string> = {
		menunggu: 'bg-amber-100 text-amber-900 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-200',
		diterima:
			'bg-emerald-100 text-emerald-900 ring-emerald-600/20 dark:bg-emerald-950 dark:text-emerald-200',
		ditolak: 'bg-red-100 text-red-900 ring-red-600/20 dark:bg-red-950 dark:text-red-200'
	};
</script>

<span
	class={cn(
		'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
		tone[status],
		className
	)}
	data-status={status}
>
	{STATUS_KINERJA_LABEL[status]}
</span>
