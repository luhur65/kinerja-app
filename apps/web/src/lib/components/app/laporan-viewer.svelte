<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import Printer from '@lucide/svelte/icons/printer';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import kinerjaMrt from '#lib/laporan/laporan-kinerja.mrt?raw';
	import rekapMrt from '#lib/laporan/rekap-kinerja.mrt?raw';
	import { loadStimulsoft, type StiReport, type Stimulsoft } from '#lib/laporan/stimulsoft.js';
	import type { DataCetak } from '#lib/server/laporan.js';

	/** Pratinjau laporan Stimulsoft dengan tombol unduh PDF, Excel, dan cetak. */
	let { cetak }: { cetak: DataCetak } = $props();

	const TEMPLATE = { 'laporan-kinerja': kinerjaMrt, 'rekap-kinerja': rekapMrt };
	const JENIS = {
		Pdf: { ext: 'pdf', mime: 'application/pdf' },
		Excel2007: {
			ext: 'xlsx',
			mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		}
	};

	let container = $state<HTMLDivElement>();
	let sti = $state.raw<Stimulsoft>();
	let report = $state.raw<StiReport>();
	let error = $state('');
	let busy = $state('');

	$effect(() => {
		const { template, license, data } = cetak;
		const el = container;
		if (!el) return;
		let stale = false;
		report = undefined;
		error = '';
		(async () => {
			const S = await loadStimulsoft(license);
			if (stale) return;
			const r = new S.Report.StiReport();
			r.load(TEMPLATE[template]);
			const dataSet = new S.System.Data.DataSet('laporan');
			dataSet.readJson(data);
			r.regData('laporan', 'laporan', dataSet);
			await new Promise<void>((resolve) => r.renderAsync(resolve));
			// Data berganti saat merender: jangan tampilkan laporan lama
			if (stale) return;

			const options = new S.Viewer.StiViewerOptions();
			options.width = '100%';
			options.height = '75vh';
			options.appearance.scrollbarsMode = true;
			options.appearance.fullScreenMode = false;
			options.appearance.showTooltips = false;
			options.toolbar.zoom = -1; // selebar halaman
			// Simpan & cetak memakai tombol kita sendiri (Bahasa Indonesia, hanya PDF & Excel)
			for (const key of [
				'showPrintButton',
				'showSaveButton',
				'showOpenButton',
				'showSendEmailButton',
				'showAboutButton',
				'showBookmarksButton',
				'showParametersButton',
				'showResourcesButton',
				'showEditorButton',
				'showDesignButton',
				'showRefreshButton',
				'showFindButton',
				'showFullScreenButton',
				'showViewModeButton'
			] as const) {
				options.toolbar[key] = false;
			}
			const viewer = new S.Viewer.StiViewer(options, 'StiViewer', false);
			el.replaceChildren();
			viewer.renderHtml(el);
			viewer.report = r;
			sti = S;
			report = r;
		})().catch((e: unknown) => {
			console.error(e);
			if (!stale) error = 'Laporan gagal ditampilkan. Periksa koneksi lalu muat ulang halaman.';
		});
		return () => {
			stale = true;
			el.replaceChildren();
		};
	});

	function unduh(jenis: keyof typeof JENIS) {
		if (!report || !sti) return;
		busy = jenis;
		const { ext, mime } = JENIS[jenis];
		const nama = `${cetak.namaBerkas}.${ext}`;
		report.exportDocumentAsync((bytes) => {
			const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: mime }));
			const a = document.createElement('a');
			a.href = url;
			a.download = nama;
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
			busy = '';
		}, sti.Report.StiExportFormat[jenis]);
	}
</script>

<div class="space-y-3">
	<div class="flex flex-wrap gap-2">
		<Button onclick={() => unduh('Pdf')} disabled={!report || busy !== ''}>
			<Download />
			{busy === 'Pdf' ? 'Menyiapkan…' : 'Unduh PDF'}
		</Button>
		<Button
			variant="secondary"
			onclick={() => unduh('Excel2007')}
			disabled={!report || busy !== ''}
		>
			<Download />
			{busy === 'Excel2007' ? 'Menyiapkan…' : 'Unduh Excel'}
		</Button>
		<Button variant="outline" onclick={() => report?.print()} disabled={!report || busy !== ''}>
			<Printer /> Cetak
		</Button>
	</div>
	{#if error}
		<Alert.Root variant="destructive"><Alert.Description>{error}</Alert.Description></Alert.Root>
	{:else if !report}
		<p class="text-sm text-muted-foreground" role="status">Menyiapkan laporan…</p>
	{/if}
	<div bind:this={container} class="overflow-hidden rounded-lg border bg-white"></div>
</div>
