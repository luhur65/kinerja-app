<script lang="ts">
	import {
		NAMA_BULAN,
		STATUS_KINERJA,
		STATUS_KINERJA_LABEL,
		formatAngka,
		namaPeriode,
		type TrenBulan
	} from '@kinerja/shared';
	import * as Table from '#lib/components/ui/table/index.js';

	/** Grafik kolom jumlah kinerja per bulan; tiap kolom menaut ke laporan bulan itu. */
	let { data }: { data: TrenBulan[] } = $props();

	/** Batas atas sumbu yang bulat (1, 2, 5 × 10ⁿ) dan habis dibagi dua agar garis tengahnya utuh. */
	const batas = $derived.by(() => {
		const max = Math.max(...data.map((d) => d.total), 2);
		const pangkat = 10 ** Math.floor(Math.log10(max));
		const langkah = [1, 2, 4, 5, 6, 8, 10].find((s) => s * pangkat >= max) ?? 10;
		const n = langkah * pangkat;
		return n % 2 ? n + 1 : n;
	});
	const sumbu = $derived([batas, batas / 2, 0]);
	const puncak = $derived(Math.max(...data.map((d) => d.total)));
	const indeksPuncak = $derived(data.findLastIndex((d) => d.total === puncak));

	let aktif = $state<number | null>(null);
	const berlabel = (i: number) =>
		data[i].total > 0 && (i === indeksPuncak || i === data.length - 1);
	const rincian = (d: TrenBulan) =>
		STATUS_KINERJA.map((s) => `${STATUS_KINERJA_LABEL[s]} ${formatAngka(d.status[s])}`).join(', ');
</script>

<figure>
	<div class="flex gap-2">
		<div
			class="flex h-52 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums"
			aria-hidden="true"
		>
			{#each sumbu as n (n)}<span class="h-0 -translate-y-2">{formatAngka(n)}</span>{/each}
		</div>
		<div class="relative min-w-0 flex-1">
			<div class="absolute inset-x-0 top-0 flex h-52 flex-col justify-between" aria-hidden="true">
				{#each sumbu as n (n)}<span class="block h-0 border-t border-border"></span>{/each}
			</div>
			<ol class="relative flex">
				{#each data as d, i (`${d.tahun}-${d.bulan}`)}
					<li class="relative min-w-0 flex-1">
						<a
							href="/laporan?bulan={d.bulan}&tahun={d.tahun}"
							class="group block rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label="{namaPeriode(d.tahun, d.bulan)}: {formatAngka(d.total)} kinerja. {rincian(
								d
							)}"
							data-sveltekit-preload-data="off"
							onpointerenter={() => (aktif = i)}
							onpointerleave={() => (aktif = null)}
							onfocus={() => (aktif = i)}
							onblur={() => (aktif = null)}
						>
							<span class="flex h-52 flex-col items-center justify-end">
								{#if berlabel(i)}
									<span class="mb-1 text-xs font-medium tabular-nums">{formatAngka(d.total)}</span>
								{/if}
								<span
									class="w-3/5 max-w-6 shrink-0 rounded-t bg-chart-1 group-hover:opacity-80"
									style:height="{(d.total / batas) * 100}%"
								></span>
							</span>
							<span class="mt-1 block text-center text-[10px] text-muted-foreground sm:text-xs">
								{NAMA_BULAN[d.bulan - 1].slice(0, 3)}
								<span class="block h-4">{i === 0 || d.bulan === 1 ? d.tahun : ''}</span>
							</span>
						</a>
						{#if aktif === i}
							<div
								class={[
									'pointer-events-none absolute top-0 z-10 w-44 rounded-md border bg-popover p-2 text-xs text-popover-foreground shadow-md',
									i < data.length / 2 ? 'left-0' : 'right-0'
								]}
								aria-hidden="true"
							>
								<span class="block text-muted-foreground">{namaPeriode(d.tahun, d.bulan)}</span>
								<span class="block text-sm font-semibold">{formatAngka(d.total)} kinerja</span>
								{#each STATUS_KINERJA as s (s)}
									<span class="flex justify-between gap-2">
										<span class="text-muted-foreground">{STATUS_KINERJA_LABEL[s]}</span>
										<span class="font-medium tabular-nums">{formatAngka(d.status[s])}</span>
									</span>
								{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		</div>
	</div>
	<details class="mt-3 text-sm">
		<summary class="cursor-pointer text-muted-foreground">Lihat sebagai tabel</summary>
		<Table.Root class="mt-2">
			<caption class="sr-only">Jumlah kinerja 12 bulan terakhir</caption>
			<Table.Header>
				<Table.Row>
					<Table.Head>Bulan</Table.Head>
					<Table.Head class="text-right">Jumlah</Table.Head>
					{#each STATUS_KINERJA as s (s)}
						<Table.Head class="text-right">
							{s === 'menunggu' ? 'Menunggu' : STATUS_KINERJA_LABEL[s]}
						</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data as d (`${d.tahun}-${d.bulan}`)}
					<Table.Row>
						<Table.Cell>{namaPeriode(d.tahun, d.bulan)}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{formatAngka(d.total)}</Table.Cell>
						{#each STATUS_KINERJA as s (s)}
							<Table.Cell class="text-right tabular-nums">{formatAngka(d.status[s])}</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</details>
</figure>
