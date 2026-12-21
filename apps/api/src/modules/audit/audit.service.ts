import { auditLogs, type Database } from '@kinerja/db';

export type AuditAction =
	| 'login.success'
	| 'login.failed'
	| 'login.blocked'
	| 'logout'
	| 'password.change'
	| 'password.reset'
	| 'user.activate'
	| 'user.deactivate';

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
