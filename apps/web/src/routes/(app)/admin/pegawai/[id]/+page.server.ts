import { error as kitError, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { fieldErrors, formString } from '#lib/server/form.js';
import { unwrap } from '#lib/server/load.js';
import { readFoto, readPegawaiForm, toPegawaiInput } from '#lib/server/pegawai.js';
import type { Actions, PageServerLoad } from './$types';

function requireId(value: string): string {
	if (!/^[1-9][0-9]{0,15}$/.test(value)) kitError(404, 'Pegawai tidak ditemukan');
	return value;
}

export const load: PageServerLoad = async (event) => {
	const client = api(event);
	const [detail, opsi] = await Promise.all([
		client.pegawai({ id: requireId(event.params.id) }).get(),
		client.pegawai.opsi.get()
	]);
	const pegawai = unwrap(detail, event.url);
	return { pegawai, values: toPegawaiInput(pegawai), opsi: unwrap(opsi, event.url) };
};

/** `userId` diambil dari data pegawai di server, bukan dari form. */
async function targetPegawai(event: RequestEvent, id: string) {
	return unwrap(await api(event).pegawai({ id }).get(), event.url);
}

export const actions: Actions = {
	simpan: async (event) => {
		const id = requireId(event.params.id);
		const values = readPegawaiForm(await event.request.formData());
		const { error } = await api(event).pegawai({ id }).patch(values);
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { simpan: { values, message: f.message, fields: f.fields } });
		}
		setFlash(event.cookies, 'success', 'Data pegawai berhasil disimpan');
		redirect(303, event.url.pathname);
	},

	foto: async (event) => {
		const id = requireId(event.params.id);
		const foto = readFoto(await event.request.formData());
		if (!foto) {
			return fail(422, { foto: fieldErrors({ foto: 'Pilih berkas foto terlebih dahulu' }) });
		}
		const { error } = await api(event).pegawai({ id }).foto.post({ foto });
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { foto: fieldErrors({ foto: f.message }) });
		}
		setFlash(event.cookies, 'success', 'Foto berhasil diganti');
		redirect(303, event.url.pathname);
	},

	reset: async (event) => {
		const p = await targetPegawai(event, requireId(event.params.id));
		const { data, error } = await api(event).users({ id: p.userId })['reset-password'].post();
		if (error || !data) {
			setFlash(event.cookies, 'error', toApiFailure(error).message);
			redirect(303, event.url.pathname);
		}
		return { kredensial: data };
	},

	status: async (event) => {
		const isActive = formString(await event.request.formData(), 'isActive') === 'true';
		const p = await targetPegawai(event, requireId(event.params.id));
		const { error } = await api(event).users({ id: p.userId }).status.patch({ isActive });
		if (error) setFlash(event.cookies, 'error', toApiFailure(error).message);
		else {
			setFlash(event.cookies, 'success', `Pegawai ${isActive ? 'diaktifkan' : 'dinonaktifkan'}`);
		}
		redirect(303, event.url.pathname);
	}
};
