import { ROLES } from '@kinerja/shared';
import {
	boolean,
	datetime,
	index,
	int,
	mysqlEnum,
	mysqlTable,
	varchar
} from 'drizzle-orm/mysql-core';
import { fk, id, timestamps } from './_helpers';

export const users = mysqlTable('users', {
	id: id(),
	kodePegawai: varchar('kode_pegawai', { length: 32 }).notNull().unique(),
	passwordHash: varchar('password_hash', { length: 255 }).notNull(),
	role: mysqlEnum('role', ROLES).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	mustChangePassword: boolean('must_change_password').notNull().default(true),
	lastLoginAt: datetime('last_login_at'),
	...timestamps
});

export const sessions = mysqlTable(
	'sessions',
	{
		/** SHA-256 hex dari token sesi; token mentah hanya ada di cookie */
		id: varchar('id', { length: 64 }).primaryKey(),
		userId: fk('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: datetime('expires_at').notNull(),
		ip: varchar('ip', { length: 64 }),
		userAgent: varchar('user_agent', { length: 255 }),
		...timestamps
	},
	(t) => [index('sessions_user_idx').on(t.userId)]
);

export const loginAttempts = mysqlTable('login_attempts', {
	/** gabungan ip + kode pegawai */
	key: varchar('key', { length: 191 }).primaryKey(),
	count: int('count').notNull().default(0),
	resetAt: datetime('reset_at').notNull()
});
