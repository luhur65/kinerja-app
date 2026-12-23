import cssUrl from 'stimulsoft-reports-js/Css/stimulsoft.viewer.office2013.whiteblue.css?url';
import reportsUrl from 'stimulsoft-reports-js/Scripts/stimulsoft.reports.pack.js?url';
import viewerUrl from 'stimulsoft-reports-js/Scripts/stimulsoft.viewer.pack.js?url';

/**
 * Pemuat Stimulsoft Reports.JS (±5,5 MB): hanya diunduh saat laporan dibuka.
 * Library ini skrip klasik yang menaruh `Stimulsoft` di window, bukan modul ES. Tipe bawaannya
 * (3 MB) memperlambat svelte-check, jadi hanya bagian yang dipakai yang dideklarasikan.
 */
export interface StiReport {
	load(json: string): void;
	regData(name: string, alias: string, data: unknown): void;
	renderAsync(onRender: () => void): void;
	exportDocumentAsync(onExport: (data: number[]) => void, format: number): void;
	print(): void;
}

interface StiViewerOptions {
	width: string;
	height: string;
	appearance: { scrollbarsMode: boolean; fullScreenMode: boolean; showTooltips: boolean };
	toolbar: Record<
		| 'showPrintButton'
		| 'showSaveButton'
		| 'showOpenButton'
		| 'showSendEmailButton'
		| 'showAboutButton'
		| 'showBookmarksButton'
		| 'showParametersButton'
		| 'showResourcesButton'
		| 'showEditorButton'
		| 'showDesignButton'
		| 'showRefreshButton'
		| 'showFindButton'
		| 'showFullScreenButton'
		| 'showViewModeButton',
		boolean
	> & { zoom: number };
}

export interface Stimulsoft {
	Base: { StiLicense: { loadFromString(key: string): void } };
	System: { Data: { DataSet: new (name: string) => { readJson(data: unknown): void } } };
	Report: {
		StiReport: new () => StiReport;
		StiExportFormat: { Pdf: number; Excel2007: number };
	};
	Viewer: {
		StiViewerOptions: new () => StiViewerOptions;
		StiViewer: new (
			options: StiViewerOptions,
			id: string,
			renderAfterCreate: boolean
		) => { report: StiReport; renderHtml(element: string | HTMLElement): void };
	};
}

function addScript(src: string): Promise<void> {
	return new Promise((resolve, reject) => {
		const el = document.createElement('script');
		el.src = src;
		el.onload = () => resolve();
		el.onerror = () => {
			el.remove();
			reject(new Error('Library laporan gagal dimuat'));
		};
		document.head.append(el);
	});
}

let loading: Promise<Stimulsoft> | undefined;

export function loadStimulsoft(license: string): Promise<Stimulsoft> {
	loading ??= (async () => {
		const css = document.createElement('link');
		css.rel = 'stylesheet';
		css.href = cssUrl;
		document.head.append(css);
		await addScript(reportsUrl);
		await addScript(viewerUrl);
		const { Stimulsoft } = window as unknown as { Stimulsoft: Stimulsoft };
		if (license) Stimulsoft.Base.StiLicense.loadFromString(license);
		return Stimulsoft;
	})().catch((error: unknown) => {
		loading = undefined; // boleh dicoba lagi
		throw error;
	});
	return loading;
}
