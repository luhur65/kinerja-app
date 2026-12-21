import { auditLogs } from '@kinerja/db';
import { beforeEach, describe, expect, test } from 'bun:test';
import { desc } from 'drizzle-orm';
import { hasTestDb, resetDb, testDb } from '../../test/helpers';

// Regresi: default kolom (NOW()) harus UTC, bukan zona sistem server MySQL
describe.skipIf(!hasTestDb)('zona waktu database', () => {
	beforeEach(resetDb);

	test('created_at dari default DB sama dengan waktu sekarang (UTC)', async () => {
		await testDb().insert(auditLogs).values({ action: 'logout' });
		const [row] = await testDb().select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(1);
		expect(Math.abs(row!.createdAt.getTime() - Date.now())).toBeLessThan(60_000);
	});
});
