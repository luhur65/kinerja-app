<script lang="ts">
	import { PREDIKAT_LABEL, formatTanggal, type EvaluasiRingkas } from '@kinerja/shared';
	import type { Snippet } from 'svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import TeksItem from './teks-item.svelte';

	let {
		evaluasi,
		evaluator,
		actions
	}: { evaluasi: EvaluasiRingkas; evaluator?: string | null; actions?: Snippet } = $props();
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>Evaluasi</h2></Card.Title>
		<Card.Description>
			{evaluasi.kode} · {formatTanggal(evaluasi.tanggal)}{evaluator ? ` · ${evaluator}` : ''}
		</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<Badge variant="secondary">{PREDIKAT_LABEL[evaluasi.predikat]}</Badge>
		<dl class="space-y-4">
			<TeksItem label="Hasil evaluasi" value={evaluasi.hasilEvaluasi} />
			<TeksItem label="Keterangan" value={evaluasi.keterangan} />
		</dl>
		{#if actions}<div class="flex flex-wrap gap-2">{@render actions()}</div>{/if}
	</Card.Content>
</Card.Root>
