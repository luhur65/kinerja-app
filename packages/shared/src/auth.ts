import type { Role } from './enums';

/** Nama cookie sesi (dipakai API & web). Nilainya token acak; DB hanya menyimpan hash-nya. */
export const SESSION_COOKIE = 'sifo_sid';

/** Batas rate-limit login tambahan per kode pegawai (lintas IP), melengkapi AUTH-04. */
export const LOGIN_MAX_ATTEMPTS_PER_KODE = 20;

/** Bentuk user yang dikembalikan `GET /auth/me` dan disimpan di `locals.user` web. */
export interface AuthUser {
	id: number;
	kodePegawai: string;
	role: Role;
	mustChangePassword: boolean;
	pegawaiId: number | null;
	nama: string | null;
}

/** Halaman awal tiap peran setelah login (AUTH-02). */
export const ROLE_HOME: Record<Role, string> = {
	admin: '/admin',
	pegawai: '/pegawai',
	pimpinan: '/pimpinan'
};
