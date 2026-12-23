import { STATUS_KINERJA_LABEL } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { cetakKinerja, cetakRekap, readFilter, readPeriode } from '#lib/server/laporan.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { user } = await event.parent();
	const sp = event.url.searchParams;
	const query = readFilter(sp);
	const client = api(event);
	const rekap = sp.get('jenis') === 'rekap';

	const opsi = unwrap(await client.laporan.opsi.get(), event.url);
	const pegawai = opsi.pegawai.find((p) => String(p.id) === query.pegawai);
	const wilayah = opsi.wilayah.find((w) => String(w.id) === query.wilayah);
	const status = Object.entries(STATUS_KINERJA_LABEL).find(([s]) => s === query.status)?.[1];
	const kop = {
		periode: readPeriode(sp),
		saringan: [
			pegawai && `Pegawai: ${pegawai.nama}`,
			wilayah && `Wilayah: ${wilayah.nama}`,
			!rekap && status && `Status: ${status}`
		]
			.filter(Boolean)
			.join(' · '),
		pencetak: user.nama ?? user.kodePegawai
	};
	if (rekap) {
		const data = unwrap(await client.laporan.rekap.get({ query }), event.url);
		return { rekap, cetak: cetakRekap(data, { ...kop, pimpinan: data.pimpinan }) };
	}
	const data = unwrap(await client.laporan.cetak.get({ query }), event.url);
	return { rekap, cetak: cetakKinerja(data, { ...kop, pimpinan: data.pimpinan, pegawai }) };
};
