import type { Database } from '@kinerja/db';
import { PREDIKAT } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError } from '../../lib/errors';
import { pageQuery, toPage } from '../../lib/pagination';
import { optionalTanggal, wibDays } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import { listEvaluasi } from './evaluasi.service';

/** Daftar evaluasi (EVA-04). Tambah/ubah/hapus ada di `/kinerja/:kode/evaluasi`. */
export const evaluasiRoutes = ({ db }: { db: Database }, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/evaluasi' }).use(plugin).get(
		'/',
		({ query }) => {
			const predikat = PREDIKAT.find((p) => p === query.predikat);
			if (query.predikat && !predikat) {
				throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
					predikat: 'Predikat tidak dikenal'
				});
			}
			wibDays(query); // tolak tanggal yang tidak ada di kalender
			return listEvaluasi(db, {
				...toPage(query),
				q: query.q?.trim() || undefined,
				predikat,
				dari: query.dari || undefined,
				sampai: query.sampai || undefined
			});
		},
		{
			auth: { roles: ['admin'] },
			query: t.Object({
				...pageQuery,
				q: t.Optional(t.String({ maxLength: 100 })),
				predikat: t.Optional(t.String({ maxLength: 20 })),
				dari: optionalTanggal,
				sampai: optionalTanggal
			})
		}
	);
