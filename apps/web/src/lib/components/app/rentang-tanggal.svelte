<script lang="ts">
	import { page } from '$app/state';
	import { Input } from '#lib/components/ui/input/index.js';

	/** Filter `?dari=` & `?sampai=` untuk DataTable. */
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
</script>

<div class="flex items-center gap-2 text-sm">
	<Input type="date" name="dari" value={param('dari')} aria-label="Dari tanggal" class="sm:w-38" />
	<span class="text-muted-foreground" aria-hidden="true">–</span>
	<Input
		type="date"
		name="sampai"
		value={param('sampai')}
		aria-label="Sampai tanggal"
		class="sm:w-38"
	/>
</div>
