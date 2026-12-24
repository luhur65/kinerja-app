<script lang="ts">
	import {
		PREDIKAT_LABEL,
		formatTanggal,
		formatTanggalWaktu,
		namaPeriode,
		type StatusKinerja
	} from '@kinerja/shared';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Clock from '@lucide/svelte/icons/clock';
	import Plus from '@lucide/svelte/icons/plus';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import StatTile from '#lib/components/app/stat-tile.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.dashboard);
	const periode = $derived(namaPeriode(d.periode.tahun, d.periode.bulan));
	const href = (s: StatusKinerja) =>
		`/pegawai/kinerja?status=${s}&bulan=${d.periode.bulan}&tahun=${d.periode.tahun}`;
</script>

<PageHeader
	title="Dashboard Pegawai"
	description="Selamat datang, {data.user.nama ?? data.user.kodePegawai}."
>
	{#snippet actions()}
		<Button href="/pegawai/kinerja/baru"><Plus /> Input kinerja</Button>
	{/snippet}
</PageHeader>

<div class="mb-6 grid gap-4 sm:grid-cols-3">
	<StatTile
		label="Menunggu"
		value={d.status.menunggu}
		href={href('menunggu')}
		icon={Clock}
		note={periode}
	/>
	<StatTile
		label="Diterima"
		value={d.status.diterima}
		href={href('diterima')}
		icon={CircleCheck}
		note={periode}
	/>
	<StatTile
		label="Ditolak"
		value={d.status.ditolak}
		href={href('ditolak')}
		icon={CircleX}
		note={periode}
	/>
</div>

<div class="grid items-start gap-6 lg:grid-cols-2">
	<Card.Root>
		<Card.Header><Card.Title><h2>Kinerja terakhir</h2></Card.Title></Card.Header>
		<Card.Content>
			{#if d.terakhir.length === 0}
				<EmptyState
					title="Belum ada kinerja"
					description="Catat kinerja pertama Anda lewat tombol Input kinerja."
				/>
			{:else}
				<ul class="divide-y">
					{#each d.terakhir as k (k.kode)}
						<li>
							<a
								href="/pegawai/kinerja/{k.kode}"
								class="flex items-start justify-between gap-3 py-3 hover:underline"
							>
								<span class="min-w-0">
									<span class="line-clamp-1 font-medium break-words">{k.deskripsiPekerjaan}</span>
									<span class="block text-xs text-muted-foreground">
										{formatTanggalWaktu(k.tanggal)}
									</span>
								</span>
								<StatusBadge status={k.status} class="shrink-0" />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header><Card.Title><h2>Evaluasi terbaru</h2></Card.Title></Card.Header>
		<Card.Content>
			{#if d.evaluasi.length === 0}
				<EmptyState
					title="Belum ada evaluasi"
					description="Evaluasi muncul setelah admin menilai kinerja Anda."
				/>
			{:else}
				<ul class="divide-y">
					{#each d.evaluasi as e (e.kinerjaKode)}
						<li>
							<a
								href="/pegawai/kinerja/{e.kinerjaKode}"
								class="block space-y-1 py-3 hover:underline"
							>
								<span class="flex items-center justify-between gap-2">
									<Badge variant="secondary">{PREDIKAT_LABEL[e.predikat]}</Badge>
									<span class="text-xs text-muted-foreground">{formatTanggal(e.tanggal)}</span>
								</span>
								<span class="line-clamp-2 text-sm break-words">{e.hasilEvaluasi}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
