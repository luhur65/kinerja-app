<script lang="ts">
	import { formatTanggalWaktu, namaPeriode } from '@kinerja/shared';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import ClipboardCheck from '@lucide/svelte/icons/clipboard-check';
	import Star from '@lucide/svelte/icons/star';
	import Users from '@lucide/svelte/icons/users';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import StatTile from '#lib/components/app/stat-tile.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.dashboard);
</script>

<PageHeader
	title="Dashboard Admin"
	description="Selamat datang, {data.user.nama ?? data.user.kodePegawai}."
/>

<div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
	<StatTile
		label="Menunggu verifikasi"
		value={d.menunggu}
		href="/admin/kinerja"
		icon={ClipboardCheck}
	/>
	<StatTile
		label="Belum dievaluasi"
		value={d.belumDievaluasi}
		href="/admin/kinerja?status=belum_dievaluasi"
		icon={Star}
	/>
	<StatTile
		label="Kinerja bulan ini"
		value={d.bulanIni}
		href="/laporan"
		icon={CalendarDays}
		note={namaPeriode(d.periode.tahun, d.periode.bulan)}
	/>
	<StatTile label="Pegawai aktif" value={d.pegawaiAktif} href="/admin/pegawai" icon={Users} />
</div>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>Paling lama menunggu</h2></Card.Title>
		{#if d.menunggu > d.antrean.length}
			<Card.Action>
				<Button variant="outline" size="sm" href="/admin/kinerja">Lihat semua</Button>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
		{#if d.antrean.length === 0}
			<EmptyState
				title="Tidak ada kinerja yang menunggu"
				description="Semua kinerja sudah diverifikasi."
			/>
		{:else}
			<ul class="divide-y">
				{#each d.antrean as k (k.kode)}
					<li>
						<a href="/admin/kinerja/{k.kode}" class="block py-3 hover:underline">
							<span class="line-clamp-1 font-medium break-words">{k.deskripsiPekerjaan}</span>
							<span class="block text-xs text-muted-foreground">
								{k.pegawai.nama} · {formatTanggalWaktu(k.tanggal)}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
</Card.Root>
