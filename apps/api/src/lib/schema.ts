import { t } from 'elysia';

/**
 * Parameter ID di path. Divalidasi sebagai string angka lalu dikonversi manual:
 * `t.Numeric` memicu TypeError di server Bun sungguhan (Elysia 1.4 mencoba
 * `Object.defineProperty` pada objek params bawaan Bun yang tidak dapat diubah).
 */
export const idParams = t.Object({
	id: t.String({ pattern: '^[1-9][0-9]{0,15}$', error: 'ID tidak valid' })
});

export const toId = (value: string): number => Number(value);
