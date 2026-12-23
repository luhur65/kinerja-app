import type { AuthUser } from '@kinerja/shared';
import { notFound } from './errors';

/** ID pegawai selalu dari sesi, tidak pernah dari parameter (AGENT.md §4.1). */
export function ownPegawaiId(user: AuthUser): number {
	if (user.pegawaiId === null) throw notFound('Akun ini tidak memiliki data pegawai');
	return user.pegawaiId;
}
