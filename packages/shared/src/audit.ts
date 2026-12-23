/** Aksi yang dicatat ke audit log (AUD-01). Tambahkan di sini saat modul baru dibuat. */
export const AUDIT_ACTIONS = [
	'login.success',
	'login.failed',
	'login.blocked',
	'logout',
	'password.change',
	'password.reset',
	'user.activate',
	'user.deactivate',
	'master.create',
	'master.update',
	'master.delete',
	'pegawai.create',
	'pegawai.update',
	'pegawai.foto',
	'profil.update',
	'kinerja.resubmit',
	'kinerja.delete',
	'kinerja.accept',
	'kinerja.reject',
	'evaluasi.create',
	'evaluasi.update',
	'evaluasi.delete'
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
	'login.success': 'Login berhasil',
	'login.failed': 'Login gagal',
	'login.blocked': 'Login diblokir (rate-limit)',
	logout: 'Logout',
	'password.change': 'Ganti password',
	'password.reset': 'Reset password',
	'user.activate': 'Aktifkan akun',
	'user.deactivate': 'Nonaktifkan akun',
	'master.create': 'Tambah master data',
	'master.update': 'Ubah master data',
	'master.delete': 'Hapus master data',
	'pegawai.create': 'Tambah pegawai',
	'pegawai.update': 'Ubah data pegawai',
	'pegawai.foto': 'Ganti foto pegawai',
	'profil.update': 'Ubah profil sendiri',
	'kinerja.resubmit': 'Ajukan ulang kinerja',
	'kinerja.delete': 'Hapus kinerja',
	'kinerja.accept': 'Terima kinerja',
	'kinerja.reject': 'Tolak kinerja',
	'evaluasi.create': 'Tambah evaluasi',
	'evaluasi.update': 'Ubah evaluasi',
	'evaluasi.delete': 'Hapus evaluasi'
};

export interface AuditLogItem {
	id: number;
	createdAt: string;
	action: AuditAction;
	actor: { id: number; kodePegawai: string } | null;
	entity: string | null;
	entityId: string | null;
	ip: string | null;
	meta: Record<string, unknown> | null;
}

export function isAuditAction(value: string): value is AuditAction {
	return (AUDIT_ACTIONS as readonly string[]).includes(value);
}
