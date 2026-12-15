import { bigint, serial, timestamp } from 'drizzle-orm/mysql-core';

/** Primary key: BIGINT UNSIGNED AUTO_INCREMENT */
export const id = () => serial('id').primaryKey();

/** Kolom foreign key yang cocok dengan `id()` */
export const fk = (name: string) => bigint(name, { mode: 'number', unsigned: true });

export const timestamps = {
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
};
