import { LAMPIRAN_MAX_BYTES, type KinerjaInput } from '@kinerja/shared';
import type { RequestEvent } from '@sveltejs/kit';
import { api, toApiFailure } from './api';
import { formString } from './form';

export function readKinerjaForm(form: FormData): KinerjaInput {
	return {
		tanggal: formString(form, 'tanggal'),
		waktu: formString(form, 'waktu'),
		deskripsiPekerjaan: formString(form, 'deskripsiPekerjaan'),
		hasilPekerjaan: formString(form, 'hasilPekerjaan'),
		keterangan: formString(form, 'keterangan')
	};
}

/** Berkas lampiran yang dipilih, atau pesan error bila terlalu besar. */
export function readLampiran(form: FormData): { file: File | null; error: string | null } {
	const value = form.get('lampiran');
	const file = value instanceof File && value.size > 0 ? value : null;
	return {
		file,
		error: file && file.size > LAMPIRAN_MAX_BYTES ? 'Ukuran lampiran maksimal 5 MB' : null
	};
}

/** Unggah lampiran setelah teks tersimpan; mengembalikan pesan error bila gagal. */
export async function uploadLampiran(
	event: RequestEvent,
	kode: string,
	file: File
): Promise<string | null> {
	const { error } = await api(event).me.kinerja({ kode }).lampiran.post({ lampiran: file });
	return error ? toApiFailure(error).message : null;
}
