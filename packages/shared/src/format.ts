import { LOCALE, TIMEZONE } from './constants';

type DateInput = Date | string | number | null | undefined;

function toDate(value: DateInput): Date | null {
	if (value === null || value === undefined || value === '') return null;
	const d = value instanceof Date ? value : new Date(value);
	return Number.isNaN(d.getTime()) ? null : d;
}

const tanggalFmt = new Intl.DateTimeFormat(LOCALE, {
	timeZone: TIMEZONE,
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

const tanggalWaktuFmt = new Intl.DateTimeFormat(LOCALE, {
	timeZone: TIMEZONE,
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false
});

/** "22 Desember 2026" (zona Asia/Jakarta). `-` bila kosong/tidak valid. */
export function formatTanggal(value: DateInput): string {
	const d = toDate(value);
	return d ? tanggalFmt.format(d) : '-';
}

/** "22 Des 2026, 14.05 WIB" (zona Asia/Jakarta). `-` bila kosong/tidak valid. */
export function formatTanggalWaktu(value: DateInput): string {
	const d = toDate(value);
	return d ? `${tanggalWaktuFmt.format(d)} WIB` : '-';
}

const angkaFmt = new Intl.NumberFormat(LOCALE);
export function formatAngka(value: number): string {
	return angkaFmt.format(value);
}
