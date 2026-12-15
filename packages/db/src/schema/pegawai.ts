import { JENIS_KELAMIN } from '@kinerja/shared';
import {
	char,
	date,
	datetime,
	index,
	mysqlEnum,
	mysqlTable,
	text,
	varchar
} from 'drizzle-orm/mysql-core';
import { fk, id, timestamps } from './_helpers';
import { golongan, jabatan, pangkat, wilayahBinaan } from './master';
import { users } from './users';

export const pegawai = mysqlTable(
	'pegawai',
	{
		id: id(),
		userId: fk('user_id')
			.notNull()
			.unique()
			.references(() => users.id, { onDelete: 'restrict' }),
		nip: char('nip', { length: 18 }).notNull().unique(),
		nama: varchar('nama', { length: 150 }).notNull(),
		tempatLahir: varchar('tempat_lahir', { length: 100 }),
		tanggalLahir: date('tanggal_lahir', { mode: 'string' }),
		jenisKelamin: mysqlEnum('jenis_kelamin', JENIS_KELAMIN).notNull(),
		agama: varchar('agama', { length: 30 }),
		statusPerkawinan: varchar('status_perkawinan', { length: 30 }),
		alamat: text('alamat'),
		noTelp: varchar('no_telp', { length: 20 }),
		pendidikanTerakhir: varchar('pendidikan_terakhir', { length: 50 }),
		fotoPath: varchar('foto_path', { length: 255 }),
		jabatanId: fk('jabatan_id').references(() => jabatan.id, { onDelete: 'restrict' }),
		pangkatId: fk('pangkat_id').references(() => pangkat.id, { onDelete: 'restrict' }),
		golonganId: fk('golongan_id').references(() => golongan.id, { onDelete: 'restrict' }),
		wilayahBinaanId: fk('wilayah_binaan_id').references(() => wilayahBinaan.id, {
			onDelete: 'restrict'
		}),
		/** Soft delete (PGW-05) */
		deletedAt: datetime('deleted_at'),
		...timestamps
	},
	(t) => [
		index('pegawai_nama_idx').on(t.nama),
		index('pegawai_wilayah_idx').on(t.wilayahBinaanId),
		index('pegawai_jabatan_idx').on(t.jabatanId)
	]
);
