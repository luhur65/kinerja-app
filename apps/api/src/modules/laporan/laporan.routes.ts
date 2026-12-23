import type { Database } from '@kinerja/db';
import { STATUS_KINERJA, toWib, wibRange } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError } from '../../lib/errors';
import { ownPegawaiId } from '../../lib/own-pegawai';
import { pageQuery, toPage } from '../../lib/pagination';
import { optionalBulan, optionalId, optionalTahun } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import { listKinerja } from '../kinerja/kinerja.service';
import { cetakLaporan, opsiLaporan, rekapLaporan } from './laporan.service';

const periodeQuery = { bulan: optionalBulan, tahun: optionalTahun };
const filterQuery = {
	...periodeQuery,
	pegawai: optionalId,
	wilayah: optionalId,
	status: t.Optional(t.String({ maxLength: 20 }))
};

/** Tanpa tahun berarti tahun berjalan; tanpa bulan berarti setahun penuh. */
const toRange = (q: { bulan?: string; tahun?: string }) =>
	wibRange(
		Number(q.tahun) || Number(toWib(new Date()).tanggal.slice(0, 4)),
		Number(q.bulan) || undefined
	);

function toFilter(q: {
	bulan?: string;
	tahun?: string;
	pegawai?: string;
	wilayah?: string;
	status?: string;
}) {
	const status = STATUS_KINERJA.find((s) => s === q.status);
	if (q.status && !status) {
		throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
			status: 'Status tidak dikenal'
		});
	}
	return {
		...toRange(q),
		pegawaiId: Number(q.pegawai) || undefined,
		wilayahId: Number(q.wilayah) || undefined,
		status
	};
}

/** Laporan semua pegawai untuk admin & pimpinan, hanya membaca (LAP-01..03). */
export const laporanRoutes = ({ db }: { db: Database }, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/laporan' })
		.use(plugin)
		.get(
			'/',
			({ query }) => {
				const { status, ...filter } = toFilter(query);
				return listKinerja(db, { ...toPage(query), ...filter, filter: status ?? 'semua' });
			},
			{
				auth: { roles: ['admin', 'pimpinan'] },
				query: t.Object({ ...pageQuery, ...filterQuery })
			}
		)
		.get('/opsi', () => opsiLaporan(db), { auth: { roles: ['admin', 'pimpinan'] } })
		.get('/rekap', ({ query }) => rekapLaporan(db, toFilter(query)), {
			auth: { roles: ['admin', 'pimpinan'] },
			query: t.Object(filterQuery)
		})
		.get('/cetak', ({ query }) => cetakLaporan(db, toFilter(query)), {
			auth: { roles: ['admin', 'pimpinan'] },
			query: t.Object(filterQuery)
		});

/** Laporan milik pegawai yang sedang login (LAP-04). Tidak menerima ID pegawai. */
export const myLaporanRoutes = ({ db }: { db: Database }, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/me/laporan' })
		.use(plugin)
		.get(
			'/',
			({ user, query }) => cetakLaporan(db, { ...toRange(query), pegawaiId: ownPegawaiId(user) }),
			{ auth: { roles: ['pegawai'] }, query: t.Object(periodeQuery) }
		);
