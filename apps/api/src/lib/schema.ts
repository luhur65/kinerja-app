import { fromWib } from '@kinerja/shared';
import { t } from 'elysia';
import { AppError } from './errors';

/**
 * Parameter ID di path. Divalidasi sebagai string angka lalu dikonversi manual:
 * `t.Numeric` memicu TypeError di server Bun sungguhan (Elysia 1.4 mencoba
 * `Object.defineProperty` pada objek params bawaan Bun yang tidak dapat diubah).
 */
export const idParams = t.Object({
	id: t.String({ pattern: '^[1-9][0-9]{0,15}$', error: 'ID tidak valid' })
});

export const toId = (value: string): number => Number(value);

/** Kode dokumen di path, mis. `KIN-202612-000001`. */
export const kodeParams = t.Object({ kode: t.String({ maxLength: 40 }) });

/** Filter ID opsional; kosong berarti tanpa filter. */
export const optionalId = t.Optional(
	t.String({ pattern: '^([1-9][0-9]{0,15})?$', error: 'Filter tidak valid' })
);

export const optionalTanggal = t.Optional(
	t.String({ maxLength: 10, error: 'Tanggal tidak valid' })
);

/** `dari` & `sampai` (YYYY-MM-DD, WIB, keduanya termasuk) → rentang waktu [from, to). */
export function wibDays(query: { dari?: string; sampai?: string }): { from?: Date; to?: Date } {
	const start = (field: 'dari' | 'sampai') => {
		const value = query[field];
		if (!value) return undefined;
		const date = fromWib(value, '00:00');
		if (!date) {
			throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
				[field]: 'Tanggal tidak valid'
			});
		}
		return date;
	};
	const last = start('sampai');
	return { from: start('dari'), to: last && new Date(last.getTime() + 24 * 3600_000) };
}

export const optionalBulan = t.Optional(
	t.String({ pattern: '^([1-9]|1[0-2])?$', error: 'Bulan tidak valid' })
);
export const optionalTahun = t.Optional(
	t.String({ pattern: '^(20[0-9]{2})?$', error: 'Tahun tidak valid' })
);
