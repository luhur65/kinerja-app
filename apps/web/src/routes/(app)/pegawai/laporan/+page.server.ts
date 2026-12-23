import { api } from '#lib/server/api.js';
import { cetakKinerja, readPeriode } from '#lib/server/laporan.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { user } = await event.parent();
	const periode = readPeriode(event.url.searchParams);
	// Library laporan ±5 MB: jangan dimuat sebelum pegawai memilih periode
	if (!event.url.searchParams.has('tahun')) return { periode, cetak: null };

	const { bulan, tahun } = periode;
	const data = unwrap(
		await api(event).me.laporan.get({ query: { bulan: bulan || undefined, tahun } }),
		event.url
	);
	const nama = user.nama ?? user.kodePegawai;
	return {
		periode,
		cetak: cetakKinerja(data, {
			periode,
			saringan: `Pegawai: ${nama}`,
			pencetak: nama,
			pimpinan: data.pimpinan,
			pegawai: { nama, nip: user.kodePegawai }
		})
	};
};
