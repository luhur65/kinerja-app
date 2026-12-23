import type { Database } from '@kinerja/db';
import { FILTER_KINERJA } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError } from '../../lib/errors';
import type { FileStorage } from '../../lib/file-storage';
import { pageQuery, toPage } from '../../lib/pagination';
import { kodeParams, optionalId, optionalTanggal, wibDays } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import { createEvaluasi, deleteEvaluasi, updateEvaluasi } from '../evaluasi/evaluasi.service';
import {
	deleteKinerja,
	getKinerja,
	lampiranKinerja,
	listKinerja,
	verifikasiKinerja
} from './kinerja.service';

const text = t.String({ maxLength: 10_000, error: 'Isian terlalu panjang atau tidak valid' });
const evaluasiBody = t.Object({
	tanggal: text,
	predikat: text,
	hasilEvaluasi: text,
	keterangan: text
});

/** Verifikasi & evaluasi oleh admin (VER-01..04, EVA-01..06); pimpinan hanya membaca detail. */
export const kinerjaRoutes = (
	{ db, lampiran }: { db: Database; lampiran: FileStorage },
	plugin: AuthPlugin
) =>
	new Elysia({ prefix: '/kinerja' })
		.use(plugin)
		.get(
			'/',
			({ query }) => {
				const filter = FILTER_KINERJA.find((s) => s === (query.status || 'menunggu'));
				if (!filter) {
					throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
						status: 'Status tidak dikenal'
					});
				}
				return listKinerja(db, {
					...toPage(query),
					...wibDays(query),
					q: query.q?.trim() || undefined,
					wilayahId: Number(query.wilayah) || undefined,
					filter
				});
			},
			{
				auth: { roles: ['admin'] },
				query: t.Object({
					...pageQuery,
					q: t.Optional(t.String({ maxLength: 100 })),
					wilayah: optionalId,
					status: t.Optional(t.String({ maxLength: 20 })),
					dari: optionalTanggal,
					sampai: optionalTanggal
				})
			}
		)
		.get('/:kode', ({ params }) => getKinerja(db, params.kode), {
			auth: { roles: ['admin', 'pimpinan'] },
			params: kodeParams
		})
		.delete(
			'/:kode',
			({ params, user, meta }) =>
				deleteKinerja(db, lampiran, { userId: user.id, ip: meta.ip }, params.kode),
			{ auth: { roles: ['admin'] }, params: kodeParams }
		)
		.get('/:kode/lampiran', ({ params }) => lampiranKinerja(db, lampiran, params.kode), {
			auth: { roles: ['admin', 'pimpinan'] },
			params: kodeParams
		})
		.post(
			'/:kode/verifikasi',
			({ params, body, user, meta }) =>
				verifikasiKinerja(db, { userId: user.id, ip: meta.ip }, params.kode, body),
			{
				auth: { roles: ['admin'] },
				params: kodeParams,
				body: t.Object({ status: text, alasan: text, versi: text })
			}
		)
		.post(
			'/:kode/evaluasi',
			({ params, body, user, meta }) =>
				createEvaluasi(db, { userId: user.id, ip: meta.ip }, params.kode, body),
			{ auth: { roles: ['admin'] }, params: kodeParams, body: evaluasiBody }
		)
		.patch(
			'/:kode/evaluasi',
			({ params, body, user, meta }) =>
				updateEvaluasi(db, { userId: user.id, ip: meta.ip }, params.kode, body),
			{ auth: { roles: ['admin'] }, params: kodeParams, body: evaluasiBody }
		)
		.delete(
			'/:kode/evaluasi',
			({ params, user, meta }) => deleteEvaluasi(db, { userId: user.id, ip: meta.ip }, params.kode),
			{ auth: { roles: ['admin'] }, params: kodeParams }
		);
