import { MASTER_CONFIG, isMasterEntity, type MasterEntity } from '@kinerja/shared';
import { error } from '@sveltejs/kit';
import { formString } from './form';

/** Validasi segmen URL `[entity]`; selain master data yang dikenal → 404. */
export function requireMasterEntity(value: string): MasterEntity {
	if (!isMasterEntity(value)) error(404, 'Jenis master data tidak dikenal');
	return value;
}

/** Baca isian form master data; field wilayah hanya dikirim untuk entitas yang memilikinya. */
export function readMasterForm(form: FormData, entity: MasterEntity) {
	const nama = formString(form, 'nama');
	if (!MASTER_CONFIG[entity].hasRegion) return { nama };
	return {
		nama,
		kecamatan: formString(form, 'kecamatan').trim(),
		kabupaten: formString(form, 'kabupaten').trim(),
		kodePos: formString(form, 'kodePos').trim()
	};
}
