import { Elysia, t } from 'elysia';
import { ownPegawaiId } from '../../lib/own-pegawai';
import type { AuthPlugin } from '../../plugins/auth';
import { fotoBody, type PegawaiDeps } from './pegawai.routes';
import { getPegawai, setFoto, updateProfil } from './pegawai.service';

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
