import type { evaluasi, kinerja } from '@kinerja/db';
import type { KinerjaDetail } from '@kinerja/shared';

type Row = typeof kinerja.$inferSelect & { evaluasi: typeof evaluasi.$inferSelect | null };

/** Bentuk detail yang boleh dilihat pegawai (tanpa ID internal & path berkas). */
export function toKinerjaDetail(row: Row): KinerjaDetail {
	return {
		kode: row.kode,
		tanggal: row.tanggal.toISOString(),
		deskripsiPekerjaan: row.deskripsiPekerjaan,
		hasilPekerjaan: row.hasilPekerjaan,
		keterangan: row.keterangan,
		status: row.status,
		alasanPenolakan: row.alasanPenolakan,
		verifiedAt: row.verifiedAt?.toISOString() ?? null,
		lampiran: row.lampiranPath?.split('.').pop() ?? null,
		evaluasi: row.evaluasi
			? {
					kode: row.evaluasi.kode,
					tanggal: row.evaluasi.tanggal,
					predikat: row.evaluasi.predikat,
					hasilEvaluasi: row.evaluasi.hasilEvaluasi,
					keterangan: row.evaluasi.keterangan
				}
			: null
	};
}
