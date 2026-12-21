import { auditLogs, users, type Database } from '@kinerja/db';
import { pageOffset, type AuditAction, type AuditLogItem, type Paginated } from '@kinerja/shared';
import { containsPattern } from '../../lib/sql';
import { and, count, desc, eq, like, type SQL } from 'drizzle-orm';

export interface AuditEntry {
	userId?: number | null;
	action: AuditAction;
	entity?: string;
	entityId?: string | number;
	meta?: Record<string, unknown>;
	ip?: string | null;
}

/** Catat aksi penting ke `audit_logs` (AUD-01). Jangan pernah memasukkan password/token ke meta. */
export async function logAudit(db: Database, entry: AuditEntry): Promise<void> {
	await db.insert(auditLogs).values({
		userId: entry.userId ?? null,
		action: entry.action,
		entity: entry.entity ?? null,
		entityId: entry.entityId === undefined ? null : String(entry.entityId),
		meta: entry.meta ?? null,
		ip: entry.ip ?? null
	});
}

export interface AuditQuery {
	page: number;
	pageSize: number;
	action?: AuditAction;
	/** cari berdasarkan kode pegawai pelaku */
	q?: string;
}

/** Daftar audit log terbaru dulu, terpaginasi (AUD-02). */
export async function listAudit(db: Database, query: AuditQuery): Promise<Paginated<AuditLogItem>> {
	const conditions: SQL[] = [];
	if (query.action) conditions.push(eq(auditLogs.action, query.action));
	if (query.q) {
		conditions.push(like(users.kodePegawai, containsPattern(query.q)));
	}
	const where = conditions.length ? and(...conditions) : undefined;

	const [rows, [totalRow]] = await Promise.all([
		db
			.select({
				id: auditLogs.id,
				createdAt: auditLogs.createdAt,
				action: auditLogs.action,
				entity: auditLogs.entity,
				entityId: auditLogs.entityId,
				ip: auditLogs.ip,
				meta: auditLogs.meta,
				actorId: users.id,
				actorKode: users.kodePegawai
			})
			.from(auditLogs)
			.leftJoin(users, eq(users.id, auditLogs.userId))
			.where(where)
			.orderBy(desc(auditLogs.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db
			.select({ total: count() })
			.from(auditLogs)
			.leftJoin(users, eq(users.id, auditLogs.userId))
			.where(where)
	]);

	return {
		data: rows.map((r) => ({
			id: r.id,
			createdAt: r.createdAt.toISOString(),
			action: r.action as AuditAction,
			actor:
				r.actorId !== null && r.actorKode !== null
					? { id: r.actorId, kodePegawai: r.actorKode }
					: null,
			entity: r.entity,
			entityId: r.entityId,
			ip: r.ip,
			meta: r.meta ?? null
		})),
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}
