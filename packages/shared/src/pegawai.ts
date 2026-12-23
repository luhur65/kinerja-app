import type { JenisKelamin, Role } from './enums';

export const AGAMA = [
	'Islam',
	'Kristen',
	'Katolik',
	'Hindu',
	'Buddha',
	'Konghucu',
	'Kepercayaan'
] as const;
export const STATUS_PERKAWINAN = ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'] as const;
export const PENDIDIKAN = [
	'SD',
	'SMP',
	'SMA/SMK',
	'D1',
	'D2',
	'D3',
	'D4',
	'S1',
	'S2',
	'S3'
] as const;

/** Peran yang boleh dimiliki akun pegawai (PGW-02); akun admin tidak dibuat dari sini. */
export const ROLE_PEGAWAI = ['pegawai', 'pimpinan'] as const satisfies readonly Role[];
export type RolePegawai = (typeof ROLE_PEGAWAI)[number];

export const STATUS_PEGAWAI = ['aktif', 'nonaktif', 'semua'] as const;
export type StatusPegawai = (typeof STATUS_PEGAWAI)[number];

export const FOTO_ACCEPT = 'image/jpeg,image/png,image/webp';

/**
 * Isian form pegawai. Semua berupa teks seperti dari form HTML; teks kosong = tidak diisi.
 * Validasi sebenarnya ada di API (`pegawai.input.ts`).
 */
export const PEGAWAI_FIELDS = [
	'nip',
	'nama',
	'role',
	'jenisKelamin',
	'tempatLahir',
	'tanggalLahir',
	'agama',
	'statusPerkawinan',
	'pendidikanTerakhir',
	'noTelp',
	'alamat',
	'jabatanId',
	'pangkatId',
	'golonganId',
	'wilayahBinaanId'
] as const;
export type PegawaiInput = Record<(typeof PEGAWAI_FIELDS)[number], string>;

export interface RefItem {
	id: number;
	nama: string;
}

export interface PegawaiListItem {
	id: number;
	userId: number;
	nip: string;
	nama: string;
	role: Role;
	isActive: boolean;
	jabatan: string | null;
	wilayahBinaan: string | null;
	fotoUrl: string | null;
}

export interface PegawaiDetail {
	id: number;
	userId: number;
	nip: string;
	nama: string;
	role: Role;
	isActive: boolean;
	mustChangePassword: boolean;
	lastLoginAt: string | null;
	jenisKelamin: JenisKelamin;
	tempatLahir: string | null;
	/** YYYY-MM-DD */
	tanggalLahir: string | null;
	agama: string | null;
	statusPerkawinan: string | null;
	pendidikanTerakhir: string | null;
	noTelp: string | null;
	alamat: string | null;
	fotoUrl: string | null;
	jabatan: RefItem | null;
	pangkat: RefItem | null;
	golongan: RefItem | null;
	wilayahBinaan: RefItem | null;
}

/** Kode login & password sementara; hanya dikembalikan sekali saat dibuat/di-reset (PGW-03). */
export interface Kredensial {
	kodePegawai: string;
	temporaryPassword: string;
}

export interface OpsiPegawai {
	jabatan: RefItem[];
	pangkat: RefItem[];
	golongan: RefItem[];
	wilayahBinaan: RefItem[];
}
