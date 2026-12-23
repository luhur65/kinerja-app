import type { Database } from '@kinerja/db';
import { STATUS_KINERJA, type AuthUser } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError } from '../../lib/errors';
import type { FileStorage } from '../../lib/file-storage';
import { ownPegawaiId } from '../../lib/own-pegawai';
import { pageQuery, toPage } from '../../lib/pagination';
import type { RequestMeta } from '../../lib/request-meta';
import type { AuthPlugin } from '../../plugins/auth';
import {
	createKinerja,
	deleteMyKinerja,
	getMyKinerja,
	lampiranResponse,
	listMyKinerja,
	removeLampiran,
	setLampiran,
	updateMyKinerja,
	type Owner
} from './my-kinerja.service';

const text = t.String({ maxLength: 10_000, error: 'Isian terlalu panjang atau tidak valid' });
const body = t.Object({
	tanggal: text,
	waktu: text,
	deskripsiPekerjaan: text,
	hasilPekerjaan: text,
	keterangan: text
});
const params = t.Object({ kode: t.String({ maxLength: 40 }) });
const lampiranBody = t.Object({
	lampiran: t.File({ error: 'Pilih berkas lampiran terlebih dahulu' })
});

const owner = (user: AuthUser, meta: RequestMeta): Owner => ({
	pegawaiId: ownPegawaiId(user),
	userId: user.id,
	ip: meta.ip
});

/** Kinerja milik pegawai yang sedang login (KIN-01..09). Tidak pernah menerima ID pegawai. */
export const myKinerjaRoutes = (
	{ db, lampiran }: { db: Database; lampiran: FileStorage },
	plugin: AuthPlugin
) =>
	new Elysia({ prefix: '/me/kinerja' })
		.use(plugin)
		.get(
			'/',
			({ user, meta, query }) => {
				const status = STATUS_KINERJA.find((s) => s === query.status);
				if (query.status && !status) {
					throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
						status: 'Status tidak dikenal'
					});
				}
				return listMyKinerja(db, owner(user, meta), {
					...toPage(query),
					q: query.q?.trim() || undefined,
					bulan: Number(query.bulan) || undefined,
					tahun: Number(query.tahun) || undefined,
					status
				});
			},
			{
				auth: { roles: ['pegawai'] },
				query: t.Object({
					...pageQuery,
					q: t.Optional(t.String({ maxLength: 100 })),
					bulan: t.Optional(t.String({ pattern: '^([1-9]|1[0-2])?$', error: 'Bulan tidak valid' })),
					tahun: t.Optional(t.String({ pattern: '^(20[0-9]{2})?$', error: 'Tahun tidak valid' })),
					status: t.Optional(t.String({ maxLength: 20 }))
				})
			}
		)
		.post('/', ({ user, meta, body }) => createKinerja(db, owner(user, meta), body), {
			auth: { roles: ['pegawai'] },
			body
		})
		.get('/:kode', ({ user, meta, params }) => getMyKinerja(db, owner(user, meta), params.kode), {
			auth: { roles: ['pegawai'] },
			params
		})
		.patch(
			'/:kode',
			({ user, meta, params, body }) => updateMyKinerja(db, owner(user, meta), params.kode, body),
			{ auth: { roles: ['pegawai'] }, params, body }
		)
		.delete(
			'/:kode',
			({ user, meta, params }) => deleteMyKinerja(db, lampiran, owner(user, meta), params.kode),
			{ auth: { roles: ['pegawai'] }, params }
		)
		.get(
			'/:kode/lampiran',
			({ user, meta, params }) => lampiranResponse(db, lampiran, owner(user, meta), params.kode),
			{ auth: { roles: ['pegawai'] }, params }
		)
		.post(
			'/:kode/lampiran',
			({ user, meta, params, body }) =>
				setLampiran(db, lampiran, owner(user, meta), params.kode, body.lampiran),
			{ auth: { roles: ['pegawai'] }, params, body: lampiranBody }
		)
		.delete(
			'/:kode/lampiran',
			({ user, meta, params }) => removeLampiran(db, lampiran, owner(user, meta), params.kode),
			{ auth: { roles: ['pegawai'] }, params }
		);
