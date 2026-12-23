import { KINERJA_MAX, fromWib, type KinerjaInput } from '@kinerja/shared';
import { FormReader } from '../../lib/form-reader';

export function parseKinerja(input: KinerjaInput) {
	const r = new FormReader(input);
	const tanggalText = r.required('tanggal', 'Tanggal', 10);
	const waktu = r.required('waktu', 'Waktu', 8).slice(0, 5);
	const tanggal = fromWib(tanggalText, waktu);

	if (tanggalText && waktu && (!tanggal || tanggalText < '2000-01-01')) {
		r.errors.tanggal ??= 'Tanggal atau waktu tidak valid';
	} else if (tanggal && tanggal.getTime() > Date.now()) {
		// KIN-06
		r.errors.tanggal = 'Tanggal dan waktu tidak boleh di masa depan';
	}

	const values = {
		tanggal: tanggal ?? new Date(0),
		deskripsiPekerjaan: r.requiredText(
			'deskripsiPekerjaan',
			'Deskripsi pekerjaan',
			KINERJA_MAX.deskripsiPekerjaan
		),
		hasilPekerjaan: r.requiredText('hasilPekerjaan', 'Hasil pekerjaan', KINERJA_MAX.hasilPekerjaan),
		keterangan: r.text('keterangan', 'Keterangan', KINERJA_MAX.keterangan)
	};
	r.done();
	return values;
}
