import { relations } from 'drizzle-orm';
import { auditLogs } from './audit';
import { evaluasi, kinerja } from './kinerja';
import { golongan, jabatan, pangkat, wilayahBinaan } from './master';
import { pegawai } from './pegawai';
import { sessions, users } from './users';

export const usersRelations = relations(users, ({ one, many }) => ({
	pegawai: one(pegawai, { fields: [users.id], references: [pegawai.userId] }),
	sessions: many(sessions)
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
	user: one(users, { fields: [sessions.userId], references: [users.id] })
}));

export const pegawaiRelations = relations(pegawai, ({ one, many }) => ({
	user: one(users, { fields: [pegawai.userId], references: [users.id] }),
	jabatan: one(jabatan, { fields: [pegawai.jabatanId], references: [jabatan.id] }),
	pangkat: one(pangkat, { fields: [pegawai.pangkatId], references: [pangkat.id] }),
	golongan: one(golongan, { fields: [pegawai.golonganId], references: [golongan.id] }),
	wilayahBinaan: one(wilayahBinaan, {
		fields: [pegawai.wilayahBinaanId],
		references: [wilayahBinaan.id]
	}),
	kinerja: many(kinerja)
}));

export const jabatanRelations = relations(jabatan, ({ many }) => ({ pegawai: many(pegawai) }));
export const pangkatRelations = relations(pangkat, ({ many }) => ({ pegawai: many(pegawai) }));
export const golonganRelations = relations(golongan, ({ many }) => ({ pegawai: many(pegawai) }));
export const wilayahBinaanRelations = relations(wilayahBinaan, ({ many }) => ({
	pegawai: many(pegawai)
}));

export const kinerjaRelations = relations(kinerja, ({ one }) => ({
	pegawai: one(pegawai, { fields: [kinerja.pegawaiId], references: [pegawai.id] }),
	verifier: one(users, { fields: [kinerja.verifiedBy], references: [users.id] }),
	evaluasi: one(evaluasi, { fields: [kinerja.id], references: [evaluasi.kinerjaId] })
}));

export const evaluasiRelations = relations(evaluasi, ({ one }) => ({
	kinerja: one(kinerja, { fields: [evaluasi.kinerjaId], references: [kinerja.id] }),
	evaluator: one(users, { fields: [evaluasi.evaluatorId], references: [users.id] })
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
	user: one(users, { fields: [auditLogs.userId], references: [users.id] })
}));
