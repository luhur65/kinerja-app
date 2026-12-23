<script lang="ts">
	import { page } from '$app/state';
	import { STATUS_KINERJA, STATUS_KINERJA_LABEL, type LaporanOpsi } from '@kinerja/shared';
	import NativeSelect from './native-select.svelte';
	import PeriodeFilter from './periode-filter.svelte';

	let {
		opsi,
		periode,
		status = false
	}: {
		opsi: LaporanOpsi;
		periode: { bulan: string; tahun: string; tahunIni: number };
		/** Tampilkan saringan status */
		status?: boolean;
	} = $props();
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
</script>

<PeriodeFilter {...periode} />
<NativeSelect
	name="pegawai"
	aria-label="Pegawai"
	placeholder="Semua pegawai"
	options={opsi.pegawai.map((p) => ({ value: String(p.id), label: `${p.nama} (${p.nip})` }))}
	value={param('pegawai')}
	class="sm:w-56"
/>
<NativeSelect
	name="wilayah"
	aria-label="Wilayah binaan"
	placeholder="Semua wilayah"
	options={opsi.wilayah.map((w) => ({ value: String(w.id), label: w.nama }))}
	value={param('wilayah')}
	class="sm:w-44"
/>
{#if status}
	<NativeSelect
		name="status"
		aria-label="Status"
		placeholder="Semua status"
		options={STATUS_KINERJA.map((s) => ({ value: s, label: STATUS_KINERJA_LABEL[s] }))}
		value={param('status')}
		class="sm:w-48"
	/>
{/if}
