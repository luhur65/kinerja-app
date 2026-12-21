import { loginAttempts, type Database } from '@kinerja/db';
import { eq, inArray, sql } from 'drizzle-orm';

export interface Limit {
	key: string;
	max: number;
}

/** Waktu (ms) sampai boleh mencoba lagi bila salah satu batas terlampaui; null bila aman. */
export async function blockedFor(db: Database, limits: Limit[]): Promise<number | null> {
	const rows = await db
		.select()
		.from(loginAttempts)
		.where(
			inArray(
				loginAttempts.key,
				limits.map((l) => l.key)
			)
		);
	const now = Date.now();
	let wait: number | null = null;
	for (const limit of limits) {
		const row = rows.find((r) => r.key === limit.key);
		if (row && row.resetAt.getTime() > now && row.count >= limit.max) {
			wait = Math.max(wait ?? 0, row.resetAt.getTime() - now);
		}
	}
	return wait;
}

/** Catat satu kegagalan untuk setiap key (atomik; jendela waktu tetap). */
export async function registerFailure(
	db: Database,
	keys: string[],
	windowMinutes: number
): Promise<void> {
	const now = new Date();
	const resetAt = new Date(now.getTime() + windowMinutes * 60_000);
	for (const key of keys) {
		await db
			.insert(loginAttempts)
			.values({ key, count: 1, resetAt })
			.onDuplicateKeyUpdate({
				set: {
					// MySQL mengevaluasi kiri→kanan: `count` dihitung dari `reset_at` lama
					count: sql`IF(${loginAttempts.resetAt} <= ${now}, 1, ${loginAttempts.count} + 1)`,
					resetAt: sql`IF(${loginAttempts.resetAt} <= ${now}, ${resetAt}, ${loginAttempts.resetAt})`
				}
			});
	}
}

export async function clearFailures(db: Database, key: string): Promise<void> {
	await db.delete(loginAttempts).where(eq(loginAttempts.key, key));
}
