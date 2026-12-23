import { TIMEZONE } from './constants';

/** Asia/Jakarta selalu UTC+7 (tanpa daylight saving). */
const OFFSET = '+07:00';

const partsFmt = new Intl.DateTimeFormat('en-CA', {
	timeZone: TIMEZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23'
});

/** Waktu → nilai `<input type="date">` & `<input type="time">` dalam WIB. */
export function toWib(value: Date | string): { tanggal: string; waktu: string } {
	const p = Object.fromEntries(
		partsFmt.formatToParts(new Date(value)).map((x) => [x.type, x.value])
	);
	return { tanggal: `${p.year}-${p.month}-${p.day}`, waktu: `${p.hour}:${p.minute}` };
}

/** `YYYY-MM-DD` yang benar-benar ada di kalender (menolak 2026-02-30). */
export function isRealDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const d = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/** Tanggal & jam WIB → waktu sebenarnya; null bila tidak valid. */
export function fromWib(tanggal: string, waktu: string): Date | null {
	if (!isRealDate(tanggal) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(waktu)) return null;
	return new Date(`${tanggal}T${waktu}:00${OFFSET}`);
}

/** Awal (termasuk) dan akhir (tidak termasuk) satu bulan atau satu tahun dalam WIB. */
export function wibRange(tahun: number, bulan?: number): { from: Date; to: Date } {
	const start = (y: number, m: number) =>
		new Date(`${y}-${String(m).padStart(2, '0')}-01T00:00:00${OFFSET}`);
	if (!bulan) return { from: start(tahun, 1), to: start(tahun + 1, 1) };
	return {
		from: start(tahun, bulan),
		to: bulan === 12 ? start(tahun + 1, 1) : start(tahun, bulan + 1)
	};
}

export const NAMA_BULAN = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember'
] as const;
