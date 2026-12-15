/**
 * Enum domain tunggal. JANGAN mendefinisikan ulang di tempat lain
 * (mencegah bug `pimpinan` vs `pemimpin` di aplikasi lama).
 */

export const ROLES = ['admin', 'pegawai', 'pimpinan'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
	admin: 'Admin',
	pegawai: 'Pegawai',
	pimpinan: 'Pimpinan'
};

export const STATUS_KINERJA = ['menunggu', 'diterima', 'ditolak'] as const;
export type StatusKinerja = (typeof STATUS_KINERJA)[number];

export const STATUS_KINERJA_LABEL: Record<StatusKinerja, string> = {
	menunggu: 'Menunggu Verifikasi',
	diterima: 'Diterima',
	ditolak: 'Ditolak'
};

export const PREDIKAT = ['sangat_baik', 'baik', 'cukup', 'kurang'] as const;
export type Predikat = (typeof PREDIKAT)[number];

export const PREDIKAT_LABEL: Record<Predikat, string> = {
	sangat_baik: 'Sangat Baik',
	baik: 'Baik',
	cukup: 'Cukup',
	kurang: 'Kurang'
};

export const JENIS_KELAMIN = ['L', 'P'] as const;
export type JenisKelamin = (typeof JENIS_KELAMIN)[number];

export const JENIS_KELAMIN_LABEL: Record<JenisKelamin, string> = {
	L: 'Laki-laki',
	P: 'Perempuan'
};
