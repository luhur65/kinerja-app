import {
	AGAMA,
	JENIS_KELAMIN,
	NIP_LENGTH,
	PENDIDIKAN,
	ROLE_PEGAWAI,
	STATUS_PERKAWINAN,
	isRealDate,
	toWib,
	type PegawaiInput
} from '@kinerja/shared';
import { FormReader } from '../../lib/form-reader';

function readContact(r: FormReader) {
	return {
		noTelp: r.match(
			'noTelp',
			/^\+?[0-9][0-9 -]{5,18}$/,
			'Nomor telepon hanya berisi 6–19 angka, spasi, atau tanda hubung'
		),
		alamat: r.text('alamat', 'Alamat', 500)
	};
}

export function parsePegawai(input: PegawaiInput) {
	const r = new FormReader(input);
	const nip = input.nip.replace(/\s/g, '');
	if (!new RegExp(`^\\d{${NIP_LENGTH}}$`).test(nip)) {
		r.errors.nip = `NIP harus ${NIP_LENGTH} angka`;
	}
	const tanggalLahir = input.tanggalLahir.trim() || null;
	if (tanggalLahir && (!isRealDate(tanggalLahir) || tanggalLahir < '1900-01-01')) {
		r.errors.tanggalLahir = 'Tanggal lahir tidak valid';
	} else if (tanggalLahir && tanggalLahir >= toWib(new Date()).tanggal) {
		r.errors.tanggalLahir = 'Tanggal lahir harus sebelum hari ini';
	}
	const role = r.requiredChoice('role', 'Peran', ROLE_PEGAWAI);
	const values = {
		nip,
		nama: r.required('nama', 'Nama', 150),
		jenisKelamin: r.requiredChoice('jenisKelamin', 'Jenis kelamin', JENIS_KELAMIN),
		tempatLahir: r.text('tempatLahir', 'Tempat lahir', 100),
		tanggalLahir,
		agama: r.choice('agama', 'Agama', AGAMA),
		statusPerkawinan: r.choice('statusPerkawinan', 'Status perkawinan', STATUS_PERKAWINAN),
		pendidikanTerakhir: r.choice('pendidikanTerakhir', 'Pendidikan terakhir', PENDIDIKAN),
		...readContact(r),
		jabatanId: r.id('jabatanId', 'Jabatan'),
		pangkatId: r.id('pangkatId', 'Pangkat'),
		golonganId: r.id('golonganId', 'Golongan'),
		wilayahBinaanId: r.id('wilayahBinaanId', 'Wilayah binaan')
	};
	r.done();
	return { role, values };
}

/** Field yang boleh diubah pegawai sendiri (PGW-07). */
export function parseProfil(input: { noTelp: string; alamat: string }) {
	const r = new FormReader(input);
	const values = readContact(r);
	r.done();
	return values;
}
