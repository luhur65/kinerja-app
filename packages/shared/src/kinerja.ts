import type { Role, StatusKinerja } from './enums';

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
