<script lang="ts">
	import { NAMA_BULAN } from '@kinerja/shared';
	import NativeSelect from './native-select.svelte';

	let { bulan, tahun, tahunIni }: { bulan: string; tahun: string; tahunIni: number } = $props();
	const daftarTahun = $derived(Array.from({ length: 5 }, (_, i) => String(tahunIni - i)));
</script>

<NativeSelect
	name="bulan"
	aria-label="Bulan"
	placeholder="Semua bulan"
	options={NAMA_BULAN.map((label, i) => ({ value: String(i + 1), label }))}
	value={bulan}
	class="sm:w-40"
/>
<NativeSelect
	name="tahun"
	aria-label="Tahun"
	options={daftarTahun.map((t) => ({ value: t, label: t }))}
	value={tahun}
	class="sm:w-28"
/>
