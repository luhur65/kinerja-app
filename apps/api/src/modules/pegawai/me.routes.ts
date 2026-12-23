import type { AuthUser } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { notFound } from '../../lib/errors';
import type { AuthPlugin } from '../../plugins/auth';
import { fotoBody, type PegawaiDeps } from './pegawai.routes';
import { getPegawai, setFoto, updateProfil } from './pegawai.service';

/** ID pegawai selalu dari sesi, tidak pernah dari parameter (AGENT.md §4.1). */
function ownPegawaiId(user: AuthUser): number {
	if (user.pegawaiId === null) throw notFound('Akun ini tidak memiliki data pegawai');
	return user.pegawaiId;
}

/** Profil milik sendiri (PGW-07). */
export const meRoutes = ({ db, foto }: PegawaiDeps, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/me' })
		.use(plugin)
		.get('/profil', ({ user }) => getPegawai(db, ownPegawaiId(user)), { auth: true })
		.patch(
			'/profil',
			({ user, meta, body }) =>
				updateProfil(db, { userId: user.id, ip: meta.ip }, ownPegawaiId(user), body),
			{
				auth: true,
				body: t.Object({
					noTelp: t.String({ maxLength: 1000, error: 'Isian tidak valid' }),
					alamat: t.String({ maxLength: 1000, error: 'Isian tidak valid' })
				})
			}
		)
		.post(
			'/foto',
			({ user, meta, body }) =>
				setFoto(db, foto, { userId: user.id, ip: meta.ip }, ownPegawaiId(user), body.foto),
			{ auth: true, body: fotoBody }
		);
