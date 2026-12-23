import type { Database } from '@kinerja/db';
import { PEGAWAI_FIELDS, STATUS_PEGAWAI, type PegawaiInput } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError, notFound } from '../../lib/errors';
import type { FotoStorage } from '../../lib/foto-storage';
import { pageQuery, toPage } from '../../lib/pagination';
import { idParams, toId } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import {
	createPegawai,
	fotoResponse,
	getPegawai,
	listPegawai,
	opsiPegawai,
	setFoto,
	updatePegawai
} from './pegawai.service';

export interface PegawaiDeps {
	db: Database;
	foto: FotoStorage;
}

export const fotoBody = t.Object({ foto: t.File({ error: 'Pilih berkas foto terlebih dahulu' }) });

// Semua field wajib dikirim (boleh kosong) agar PATCH tidak mengosongkan data diam-diam
const body = t.Object(
	Object.fromEntries(
		PEGAWAI_FIELDS.map((f) => [f, t.String({ maxLength: 1000, error: 'Isian tidak valid' })])
	) as Record<keyof PegawaiInput, ReturnType<typeof t.String>>
);

const optionalId = t.Optional(
	t.String({ pattern: '^([1-9][0-9]{0,15})?$', error: 'Filter tidak valid' })
);

/** Pengelolaan pegawai (PGW-01..06). Aktif/nonaktif & reset password ada di `/users/:id`. */
export const pegawaiRoutes = ({ db, foto }: PegawaiDeps, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/pegawai' })
		.use(plugin)
		.get(
			'/',
			({ query }) => {
				const status = STATUS_PEGAWAI.find((s) => s === (query.status || 'aktif'));
				if (!status) {
					throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
						status: 'Status tidak dikenal'
					});
				}
				return listPegawai(db, {
					...toPage(query),
					q: query.q?.trim() || undefined,
					jabatanId: Number(query.jabatan) || undefined,
					wilayahId: Number(query.wilayah) || undefined,
					status
				});
			},
			{
				auth: { roles: ['admin'] },
				query: t.Object({
					...pageQuery,
					q: t.Optional(t.String({ maxLength: 100 })),
					jabatan: optionalId,
					wilayah: optionalId,
					status: t.Optional(t.String({ maxLength: 20 }))
				})
			}
		)
		.get('/opsi', () => opsiPegawai(db), { auth: { roles: ['admin'] } })
		.post(
			'/',
			({ body, user, meta }) => createPegawai(db, { userId: user.id, ip: meta.ip }, body),
			{
				auth: { roles: ['admin'] },
				body
			}
		)
		.get('/:id', ({ params }) => getPegawai(db, toId(params.id)), {
			auth: { roles: ['admin'] },
			params: idParams
		})
		.patch(
			'/:id',
			({ params, body, user, meta }) =>
				updatePegawai(db, { userId: user.id, ip: meta.ip }, toId(params.id), body),
			{ auth: { roles: ['admin'] }, params: idParams, body }
		)
		.post(
			'/:id/foto',
			({ params, body, user, meta }) =>
				setFoto(db, foto, { userId: user.id, ip: meta.ip }, toId(params.id), body.foto),
			{ auth: { roles: ['admin'] }, params: idParams, body: fotoBody }
		)
		.get(
			'/:id/foto',
			({ params, user }) => {
				const id = toId(params.id);
				// Pegawai hanya boleh melihat fotonya sendiri; 404 agar keberadaan data tidak bocor
				if (user.role === 'pegawai' && user.pegawaiId !== id)
					throw notFound('Foto tidak ditemukan');
				return fotoResponse(db, foto, id);
			},
			{ auth: true, params: idParams }
		);
