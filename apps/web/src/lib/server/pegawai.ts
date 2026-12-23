import { PEGAWAI_FIELDS, type PegawaiDetail, type PegawaiInput } from '@kinerja/shared';
import { formString } from './form';

export function readPegawaiForm(form: FormData): PegawaiInput {
	return Object.fromEntries(PEGAWAI_FIELDS.map((f) => [f, formString(form, f)])) as PegawaiInput;
}

/** Data pegawai → isian form (semua teks; kosong bila tidak diisi). */
export function toPegawaiInput(p: PegawaiDetail): PegawaiInput {
	const ref = (r: { id: number } | null) => (r ? String(r.id) : '');
	return {
		nip: p.nip,
		nama: p.nama,
		role: p.role,
		jenisKelamin: p.jenisKelamin,
		tempatLahir: p.tempatLahir ?? '',
		tanggalLahir: p.tanggalLahir ?? '',
		agama: p.agama ?? '',
		statusPerkawinan: p.statusPerkawinan ?? '',
		pendidikanTerakhir: p.pendidikanTerakhir ?? '',
		noTelp: p.noTelp ?? '',
		alamat: p.alamat ?? '',
		jabatanId: ref(p.jabatan),
		pangkatId: ref(p.pangkat),
		golonganId: ref(p.golongan),
		wilayahBinaanId: ref(p.wilayahBinaan)
	};
}

/** Ambil berkas foto dari form; berkas kosong berarti tidak ada yang dipilih. */
export function readFoto(form: FormData): File | null {
	const foto = form.get('foto');
	return foto instanceof File && foto.size > 0 ? foto : null;
}
