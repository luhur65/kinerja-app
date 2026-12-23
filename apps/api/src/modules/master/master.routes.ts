import type { Database } from '@kinerja/db';
import { isMasterEntity, type MasterEntity } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { notFound } from '../../lib/errors';
import { pageQuery, toPage } from '../../lib/pagination';
import { idParams, toId } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import { createMaster, deleteMaster, getMaster, listMaster, updateMaster } from './master.service';

const entityParams = t.Object({ entity: t.String({ maxLength: 20 }) });
const itemParams = t.Object({ ...entityParams.properties, ...idParams.properties });

// Aturan nama (wajib, panjang per entitas) ditegakkan di service setelah spasi dirapikan
const body = t.Object({
	nama: t.String({ maxLength: 500, error: 'Nama wajib diisi' }),
	kecamatan: t.Optional(t.String({ maxLength: 100, error: 'Kecamatan maksimal 100 karakter' })),
	kabupaten: t.Optional(t.String({ maxLength: 100, error: 'Kabupaten maksimal 100 karakter' })),
	kodePos: t.Optional(t.String({ pattern: '^([0-9]{5})?$', error: 'Kode pos harus 5 angka' }))
});

function toEntity(value: string): MasterEntity {
	if (!isMasterEntity(value)) throw notFound('Jenis master data tidak dikenal');
	return value;
}

const auth = { roles: ['admin'] } as const;

/** CRUD jabatan, pangkat, golongan, dan wilayah binaan (MST-01..05). */
export const masterRoutes = ({ db }: { db: Database }, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/master' })
		.use(plugin)
		.get(
			'/:entity',
			({ params, query }) =>
				listMaster(db, toEntity(params.entity), {
					...toPage(query),
					q: query.q?.trim() || undefined
				}),
			{
				auth,
				params: entityParams,
				query: t.Object({ ...pageQuery, q: t.Optional(t.String({ maxLength: 100 })) })
			}
		)
		.post(
			'/:entity',
			({ params, body, user, meta }) =>
				createMaster(db, { userId: user.id, ip: meta.ip }, toEntity(params.entity), body),
			{ auth, params: entityParams, body }
		)
		.get('/:entity/:id', ({ params }) => getMaster(db, toEntity(params.entity), toId(params.id)), {
			auth,
			params: itemParams
		})
		.patch(
			'/:entity/:id',
			({ params, body, user, meta }) =>
				updateMaster(
					db,
					{ userId: user.id, ip: meta.ip },
					toEntity(params.entity),
					toId(params.id),
					body
				),
			{ auth, params: itemParams, body }
		)
		.delete(
			'/:entity/:id',
			({ params, user, meta }) =>
				deleteMaster(
					db,
					{ userId: user.id, ip: meta.ip },
					toEntity(params.entity),
					toId(params.id)
				),
			{ auth, params: itemParams }
		);
