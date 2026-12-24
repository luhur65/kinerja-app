<script lang="ts">
	import { formatAngka, namaPeriode } from '@kinerja/shared';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import ClipboardCheck from '@lucide/svelte/icons/clipboard-check';
	import FileText from '@lucide/svelte/icons/file-text';
	import Printer from '@lucide/svelte/icons/printer';
	import UserX from '@lucide/svelte/icons/user-x';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import StatTile from '#lib/components/app/stat-tile.svelte';
	import TrenChart from '#lib/components/app/tren-chart.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.dashboard);
	const periode = $derived(namaPeriode(d.periode.tahun, d.periode.bulan));
	const qs = $derived(`bulan=${d.periode.bulan}&tahun=${d.periode.tahun}`);
	const angka = 'text-right tabular-nums';
</script>

<PageHeader
	title="Dashboard Pimpinan"
	description="Selamat datang, {data.user.nama ?? data.user.kodePegawai}."
>
	{#snippet actions()}
		<Button variant="outline" href="/laporan"><FileText /> Buka laporan</Button>
		<Button href="/laporan/cetak?jenis=rekap&{qs}"><Printer /> Cetak rekap</Button>
	{/snippet}
</PageHeader>

<div class="mb-6 grid gap-4 sm:grid-cols-3">
	<StatTile
		label="Kinerja bulan ini"
		value={d.total}
		href="/laporan?{qs}"
		icon={CalendarDays}
		note={periode}
	/>
	<StatTile
		label="Menunggu verifikasi"
		value={d.menunggu}
		href="/laporan?{qs}&status=menunggu"
		icon={ClipboardCheck}
		note={periode}
	/>
	<StatTile
		label="Pegawai belum input"
		value={d.belumInput}
		href="/laporan/rekap?{qs}"
		icon={UserX}
		note="dari {formatAngka(d.pegawai)} pegawai, {periode}"
	/>
</div>

<div class="space-y-6">
	<Card.Root>
		<Card.Header>
			<Card.Title><h2>Jumlah kinerja 12 bulan terakhir</h2></Card.Title>
			<Card.Description>Menurut tanggal pekerjaan. Bulan ini masih berjalan.</Card.Description>
		</Card.Header>
		<Card.Content class="overflow-visible"><TrenChart data={d.tren} /></Card.Content>
	</Card.Root>

	<div class="grid items-start gap-6 xl:grid-cols-2">
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Rekap per wilayah</h2></Card.Title>
				<Card.Description>{periode}</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if d.wilayah.length === 0}
					<EmptyState title="Belum ada pegawai" />
				{:else}
					<Table.Root>
						<caption class="sr-only">Rekap kinerja per wilayah {periode}</caption>
						<Table.Header>
							<Table.Row>
								<Table.Head>Wilayah</Table.Head>
								<Table.Head class={angka}>Pegawai</Table.Head>
								<Table.Head class={angka}>Kinerja</Table.Head>
								<Table.Head class="hidden sm:table-cell {angka}">Diterima</Table.Head>
								<Table.Head class="hidden sm:table-cell {angka}">Ditolak</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each d.wilayah as w (w.id)}
								<Table.Row>
									<Table.Cell class="whitespace-normal">
										{#if w.id}
											<a href="/laporan/rekap?{qs}&wilayah={w.id}" class="hover:underline">
												{w.nama}
											</a>
										{:else}
											<span class="text-muted-foreground">Tanpa wilayah</span>
										{/if}
									</Table.Cell>
									<Table.Cell class={angka}>{formatAngka(w.pegawai)}</Table.Cell>
									<Table.Cell class={angka}>{formatAngka(w.total)}</Table.Cell>
									<Table.Cell class="hidden sm:table-cell {angka}">
										{formatAngka(w.status.diterima)}
									</Table.Cell>
									<Table.Cell class="hidden sm:table-cell {angka}">
										{formatAngka(w.status.ditolak)}
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Pegawai paling aktif</h2></Card.Title>
				<Card.Description>Menurut kinerja yang diterima, {periode}</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if d.peringkat.length === 0}
					<EmptyState title="Belum ada kinerja bulan ini" />
				{:else}
					<Table.Root>
						<caption class="sr-only">Peringkat keaktifan pegawai {periode}</caption>
						<Table.Header>
							<Table.Row>
								<Table.Head class="w-8">No</Table.Head>
								<Table.Head>Pegawai</Table.Head>
								<Table.Head class={angka}>Diterima</Table.Head>
								<Table.Head class={angka}>Diajukan</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each d.peringkat as p, i (p.pegawai.id)}
								<Table.Row>
									<Table.Cell class="tabular-nums">{i + 1}</Table.Cell>
									<Table.Cell class="whitespace-normal">
										<a href="/laporan?{qs}&pegawai={p.pegawai.id}" class="hover:underline">
											{p.pegawai.nama}
										</a>
										<span class="block text-xs text-muted-foreground">
											{p.pegawai.wilayahBinaan ?? 'Tanpa wilayah'}
										</span>
									</Table.Cell>
									<Table.Cell class={angka}>{formatAngka(p.diterima)}</Table.Cell>
									<Table.Cell class={angka}>{formatAngka(p.total)}</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
</div>
