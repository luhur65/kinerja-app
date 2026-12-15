import { index, json, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { fk, id } from './_helpers';
import { users } from './users';

export const auditLogs = mysqlTable(
	'audit_logs',
	{
		id: id(),
		userId: fk('user_id').references(() => users.id, { onDelete: 'set null' }),
		action: varchar('action', { length: 64 }).notNull(),
		entity: varchar('entity', { length: 64 }),
		entityId: varchar('entity_id', { length: 64 }),
		meta: json('meta').$type<Record<string, unknown>>(),
		ip: varchar('ip', { length: 64 }),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [
		index('audit_user_idx').on(t.userId),
		index('audit_action_idx').on(t.action),
		index('audit_created_idx').on(t.createdAt)
	]
);
