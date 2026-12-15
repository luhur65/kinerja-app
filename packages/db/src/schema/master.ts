import { mysqlTable, varchar } from 'drizzle-orm/mysql-core';
import { id, timestamps } from './_helpers';

export const jabatan = mysqlTable('jabatan', {
	id: id(),
	kode: varchar('kode', { length: 20 }).notNull().unique(),
	nama: varchar('nama', { length: 150 }).notNull().unique(),
	...timestamps
});

export const pangkat = mysqlTable('pangkat', {
	id: id(),
	kode: varchar('kode', { length: 20 }).notNull().unique(),
	nama: varchar('nama', { length: 150 }).notNull().unique(),
	...timestamps
});

export const golongan = mysqlTable('golongan', {
	id: id(),
	kode: varchar('kode', { length: 20 }).notNull().unique(),
	nama: varchar('nama', { length: 50 }).notNull().unique(),
	...timestamps
});

export const wilayahBinaan = mysqlTable('wilayah_binaan', {
	id: id(),
	kode: varchar('kode', { length: 20 }).notNull().unique(),
	nama: varchar('nama', { length: 150 }).notNull().unique(),
	kecamatan: varchar('kecamatan', { length: 100 }),
	kabupaten: varchar('kabupaten', { length: 100 }),
	kodePos: varchar('kode_pos', { length: 10 }),
	...timestamps
});
