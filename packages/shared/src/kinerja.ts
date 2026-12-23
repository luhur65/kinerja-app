import { STATUS_KINERJA_LABEL, type Predikat, type Role, type StatusKinerja } from './enums';

/**
 * State machine status kinerja (PRD §6.1).
 * Kunci: status asal → daftar transisi sah beserta peran yang boleh melakukannya.
 */
export const KINERJA_TRANSITIONS: Record<
	StatusKinerja,
	ReadonlyArray<{ to: StatusKinerja; by: Role }>
> = {
	menunggu: [
		{ to: 'diterima', by: 'admin' },
		{ to: 'ditolak', by: 'admin' }
	],
	ditolak: [{ to: 'menunggu', by: 'pegawai' }],
	diterima: []
};

export function canTransition(from: StatusKinerja, to: StatusKinerja, role: Role): boolean {
	return KINERJA_TRANSITIONS[from].some((t) => t.to === to && t.by === role);
}

/** Pegawai hanya boleh mengubah/menghapus kinerja berstatus ini (KIN-05). */
export function isKinerjaEditableByPegawai(status: StatusKinerja): boolean {
	return status === 'menunggu' || status === 'ditolak';
}

/** Evaluasi hanya untuk kinerja yang sudah diverifikasi (EVA-01). */
export function isKinerjaEvaluable(status: StatusKinerja): boolean {
	return status === 'diterima' || status === 'ditolak';
}

export const LAMPIRAN_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';

/** Batas panjang teks kinerja (dipakai form & API). */
export const KINERJA_MAX = {
	deskripsiPekerjaan: 2000,
	hasilPekerjaan: 5000,
	keterangan: 2000
} as const;

/** Isian form kinerja; tanggal & waktu dalam WIB. */
export interface KinerjaInput {
	/** YYYY-MM-DD */
	tanggal: string;
	/** HH:MM */
	waktu: string;
	deskripsiPekerjaan: string;
	hasilPekerjaan: string;
	keterangan: string;
}

export interface KinerjaListItem {
	kode: string;
	tanggal: string;
	deskripsiPekerjaan: string;
	status: StatusKinerja;
	adaLampiran: boolean;
	predikat: Predikat | null;
}

export interface EvaluasiRingkas {
	kode: string;
	tanggal: string;
	predikat: Predikat;
	hasilEvaluasi: string;
	keterangan: string | null;
}

export interface KinerjaDetail {
	kode: string;
	tanggal: string;
	deskripsiPekerjaan: string;
	hasilPekerjaan: string;
	keterangan: string | null;
	status: StatusKinerja;
	alasanPenolakan: string | null;
	verifiedAt: string | null;
	/** Jenis berkas lampiran, mis. `pdf`; null bila tidak ada */
	lampiran: string | null;
	evaluasi: EvaluasiRingkas | null;
}

export const ALASAN_MAX = 2000;
export const EVALUASI_MAX = { hasilEvaluasi: 5000, keterangan: 2000 } as const;

/** Saringan daftar kinerja admin; `belum_dievaluasi` = sudah diverifikasi tanpa evaluasi. */
export const FILTER_KINERJA = [
	'menunggu',
	'belum_dievaluasi',
	'diterima',
	'ditolak',
	'semua'
] as const;
export type FilterKinerja = (typeof FILTER_KINERJA)[number];

export const FILTER_KINERJA_LABEL: Record<FilterKinerja, string> = {
	menunggu: STATUS_KINERJA_LABEL.menunggu,
	belum_dievaluasi: 'Belum Dievaluasi',
	diterima: STATUS_KINERJA_LABEL.diterima,
	ditolak: STATUS_KINERJA_LABEL.ditolak,
	semua: 'Semua status'
};

export interface PegawaiRingkas {
	id: number;
	nip: string;
	nama: string;
	wilayahBinaan: string | null;
}

export interface KinerjaAdminListItem extends KinerjaListItem {
	pegawai: PegawaiRingkas;
}

export interface KinerjaAdminDetail extends KinerjaDetail {
	pegawai: PegawaiRingkas;
	/** Kode akun yang memverifikasi */
	verifier: string | null;
	/** Kode akun yang mengevaluasi */
	evaluator: string | null;
	/** Sidik isi kinerja; dikirim balik saat verifikasi agar yang disetujui = yang dilihat */
	versi: string;
}

/** `status` = `diterima` atau `ditolak`; alasan wajib bila ditolak. */
export interface VerifikasiInput {
	status: string;
	alasan: string;
	versi: string;
}

export interface EvaluasiInput {
	/** YYYY-MM-DD */
	tanggal: string;
	predikat: string;
	hasilEvaluasi: string;
	keterangan: string;
}

export interface EvaluasiListItem {
	kode: string;
	tanggal: string;
	predikat: Predikat;
	kinerja: { kode: string; deskripsiPekerjaan: string; status: StatusKinerja };
	pegawai: PegawaiRingkas;
}
