import { PREDIKAT, STATUS_KINERJA } from '@kinerja/shared';
import {
	date,
	datetime,
	index,
	mysqlEnum,
	mysqlTable,
	text,
	varchar
} from 'drizzle-orm/mysql-core';
import { fk, id, timestamps } from './_helpers';
import { pegawai } from './pegawai';
import { users } from './users';

export const kinerja = mysqlTable(
	'kinerja',
	{
		id: id(),
		/** KIN-YYYYMM-NNNNNN, dibuat server (KIN-02) */
		kode: varchar('kode', { length: 20 }).notNull().unique(),
		pegawaiId: fk('pegawai_id')
			.notNull()
			.references(() => pegawai.id, { onDelete: 'restrict' }),
		tanggal: datetime('tanggal').notNull(),
		/** Teks mentah, tanpa HTML (KIN-09) */
		deskripsiPekerjaan: text('deskripsi_pekerjaan').notNull(),
		hasilPekerjaan: text('hasil_pekerjaan').notNull(),
		keterangan: text('keterangan'),
		lampiranPath: varchar('lampiran_path', { length: 255 }),
		status: mysqlEnum('status', STATUS_KINERJA).notNull().default('menunggu'),
		alasanPenolakan: text('alasan_penolakan'),
		verifiedBy: fk('verified_by').references(() => users.id, { onDelete: 'set null' }),
		verifiedAt: datetime('verified_at'),
		...timestamps
	},
	(t) => [
		index('kinerja_pegawai_tanggal_idx').on(t.pegawaiId, t.tanggal),
		index('kinerja_status_idx').on(t.status),
		index('kinerja_tanggal_idx').on(t.tanggal)
	]
);

export const evaluasi = mysqlTable('evaluasi', {
	id: id(),
	/** EVA-YYYYMM-NNNNNN, dibuat server (EVA-03) */
	kode: varchar('kode', { length: 20 }).notNull().unique(),
	/** Maksimal satu evaluasi per kinerja (EVA-01) */
	kinerjaId: fk('kinerja_id')
		.notNull()
		.unique()
		.references(() => kinerja.id, { onDelete: 'cascade' }),
	evaluatorId: fk('evaluator_id').references(() => users.id, { onDelete: 'set null' }),
	tanggal: date('tanggal', { mode: 'string' }).notNull(),
	predikat: mysqlEnum('predikat', PREDIKAT).notNull(),
	hasilEvaluasi: text('hasil_evaluasi').notNull(),
	keterangan: text('keterangan'),
	...timestamps
});
