import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { auditLogs, jabatan, pegawai, users, wilayahBinaan } from '@kinerja/db';
import { FOTO_MAX_BYTES, type PegawaiInput } from '@kinerja/shared';
import { beforeEach, describe, expect, test } from 'bun:test';
import {
	call,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	testDb,
	TEST_STORAGE
} from '../../../test/helpers';

const NIP_A = '199001012020121001';
const NIP_B = '198505052010012002';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

const input = (over: Partial<PegawaiInput> = {}): PegawaiInput => ({
	nip: NIP_A,
	nama: 'Budi Santoso',
	role: 'pegawai',
	jenisKelamin: 'L',
	tempatLahir: '',
	tanggalLahir: '',
	agama: '',
	statusPerkawinan: '',
	pendidikanTerakhir: '',
	noTelp: '',
	alamat: '',
	jabatanId: '',
	pangkatId: '',
	golonganId: '',
	wilayahBinaanId: '',
	...over
});

const fotoForm = (data: Uint8Array<ArrayBuffer>, name = 'foto.png', type = 'image/png') => {
	const form = new FormData();
	form.append('foto', new File([data], name, { type }));
	return form;
};

describe.skipIf(!hasTestDb)('pegawai (PGW-01..07)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		const { cookie } = await loginAs(app, 'admin', 'admin-pass-1');
		const add = (over: Partial<PegawaiInput> = {}) =>
			call(app, '/pegawai', { cookie, body: input(over) });
		/** Buat pegawai, lalu login setelah mengganti password sementara. */
		const addAndLogin = async (over: Partial<PegawaiInput> = {}) => {
			const { json } = await add(over);
			const s = await loginAs(app, json.kodePegawai, json.temporaryPassword);
			await call(app, '/auth/change-password', {
				cookie: s.cookie,
				body: { oldPassword: json.temporaryPassword, newPassword: 'password-baru-1' }
			});
			return { id: json.id as number, userId: s.user.id as number, cookie: s.cookie };
		};
		return { app, cookie, add, addAndLogin };
	}

	test('membuat pegawai + akun; login dengan NIP & password sementara, wajib ganti', async () => {
		const { app, cookie, add } = await setup();
		const res = await add({
			role: 'pimpinan',
			tanggalLahir: '1990-01-01',
			noTelp: '0812-3456-789'
		});
		expect(res.status).toBe(200);
		expect(res.json.kodePegawai).toBe(NIP_A);

		const { user } = await loginAs(app, NIP_A, res.json.temporaryPassword);
		expect(user).toMatchObject({
			role: 'pimpinan',
			mustChangePassword: true,
			nama: 'Budi Santoso',
			pegawaiId: res.json.id
		});
		const detail = await call(app, `/pegawai/${res.json.id}`, { cookie });
		expect(detail.json).toMatchObject({
			nip: NIP_A,
			tanggalLahir: '1990-01-01',
			tempatLahir: null,
			isActive: true
		});
		expect(JSON.stringify(detail.json)).not.toContain('password_hash');
		// Password sementara tidak boleh ikut tercatat
		const logs = JSON.stringify(await testDb().select().from(auditLogs));
		expect(logs).toContain('pegawai.create');
		expect(logs).not.toContain(res.json.temporaryPassword);
	});

	test('NIP kembar → 409 di field nip dan tidak menyisakan akun yatim', async () => {
		const { add } = await setup();
		await add();
		const res = await add({ nama: 'Orang Lain' });
		expect(res.status).toBe(409);
		expect(res.json.error.fields.nip).toBe('NIP sudah terdaftar');
		expect(await testDb().select().from(users)).toHaveLength(2);
	});

	test('referensi tidak ada → 422 di field terkait, transaksi dibatalkan', async () => {
		const { add } = await setup();
		for (const f of ['jabatanId', 'pangkatId', 'golonganId', 'wilayahBinaanId'] as const) {
			const res = await add({ [f]: '99999' });
			expect(res.status).toBe(422);
			expect(Object.keys(res.json.error.fields)).toEqual([f]);
		}
		expect(await testDb().select().from(users)).toHaveLength(1);
	});

	test('semua kesalahan isian dilaporkan sekaligus; peran admin ditolak', async () => {
		const { add } = await setup();
		const res = await add({
			nip: '123',
			nama: ' ',
			role: 'admin',
			jenisKelamin: 'X',
			tanggalLahir: '2025-02-30',
			agama: 'Lain',
			noTelp: 'abc'
		});
		expect(res.status).toBe(422);
		expect(Object.keys(res.json.error.fields).sort()).toEqual(
			['agama', 'jenisKelamin', 'nama', 'nip', 'noTelp', 'role', 'tanggalLahir'].sort()
		);
		expect((await add({ tanggalLahir: '2999-01-01' })).json.error.fields.tanggalLahir).toBeString();
	});

	test('field yang tidak dikirim ditolak, bukan dikosongkan diam-diam', async () => {
		const { app, cookie, add } = await setup();
		const { id } = (await add({ alamat: 'Jl. Mawar' })).json;
		const res = await call(app, `/pegawai/${id}`, {
			method: 'PATCH',
			cookie,
			body: { nama: 'Baru' }
		});
		expect(res.status).toBe(422);
		expect((await call(app, `/pegawai/${id}`, { cookie })).json.alamat).toBe('Jl. Mawar');
	});

	test('mengubah NIP ikut mengubah kode login; simpan tanpa perubahan berhasil', async () => {
		const { app, cookie, addAndLogin } = await setup();
		const { id } = await addAndLogin();
		const patch = (over: Partial<PegawaiInput>) =>
			call(app, `/pegawai/${id}`, { method: 'PATCH', cookie, body: input(over) });
		expect((await patch({})).status).toBe(200);
		expect((await patch({ nip: NIP_B })).json.nip).toBe(NIP_B);
		await loginAs(app, NIP_B, 'password-baru-1');
		const old = await call(app, '/auth/login', {
			body: { kodePegawai: NIP_A, password: 'password-baru-1' }
		});
		expect(old.status).toBe(401);
	});

	test('daftar: cari, filter jabatan/wilayah/status', async () => {
		const { app, cookie, add } = await setup();
		const [j] = await testDb()
			.insert(jabatan)
			.values({ kode: 'JAB-001', nama: 'Penyuluh' })
			.$returningId();
		const [w] = await testDb()
			.insert(wilayahBinaan)
			.values({ kode: 'WIL-001', nama: 'Percut' })
			.$returningId();
		await add({ jabatanId: String(j!.id) });
		await add({ nip: NIP_B, nama: 'Siti Aminah', wilayahBinaanId: String(w!.id) });
		const names = async (qs: string) =>
			(await call(app, `/pegawai?${qs}`, { cookie })).json.data.map(
				(r: { nama: string }) => r.nama
			);

		expect(await names('')).toEqual(['Budi Santoso', 'Siti Aminah']);
		expect(await names('q=siti')).toEqual(['Siti Aminah']);
		expect(await names('q=1990')).toEqual(['Budi Santoso']);
		expect(await names(`jabatan=${j!.id}`)).toEqual(['Budi Santoso']);
		expect(await names(`wilayah=${w!.id}&jabatan=`)).toEqual(['Siti Aminah']);
		expect(await names('status=nonaktif')).toEqual([]);
		expect((await call(app, '/pegawai?status=aneh', { cookie })).status).toBe(422);
		const opsi = (await call(app, '/pegawai/opsi', { cookie })).json;
		expect(opsi.jabatan).toEqual([{ id: j!.id, nama: 'Penyuluh' }]);
	});

	test('nonaktifkan = soft delete: sesi putus, data tetap ada, bisa diaktifkan lagi (PGW-05)', async () => {
		const { app, cookie, addAndLogin } = await setup();
		const p = await addAndLogin();
		const setStatus = (isActive: boolean) =>
			call(app, `/users/${p.userId}/status`, { method: 'PATCH', cookie, body: { isActive } });

		await setStatus(false);
		expect((await call(app, '/me/profil', { cookie: p.cookie })).status).toBe(401);
		const [row] = await testDb().select().from(pegawai);
		expect(row!.deletedAt).toBeInstanceOf(Date);
		expect((await call(app, '/pegawai', { cookie })).json.meta.total).toBe(0);
		expect((await call(app, '/pegawai?status=nonaktif', { cookie })).json.meta.total).toBe(1);

		await setStatus(true);
		const again = await loginAs(app, NIP_A, 'password-baru-1');
		expect(again.user.pegawaiId).toBe(p.id);
	});

	test('RBAC: pegawai & pimpinan tidak bisa mengelola pegawai', async () => {
		const { app, addAndLogin } = await setup();
		const a = await addAndLogin();
		const b = await addAndLogin({ nip: NIP_B, role: 'pimpinan' });
		for (const cookie of [a.cookie, b.cookie]) {
			for (const [method, path, body] of [
				['GET', '/pegawai', undefined],
				['GET', '/pegawai/opsi', undefined],
				['GET', `/pegawai/${a.id}`, undefined],
				['POST', '/pegawai', input()],
				['PATCH', `/pegawai/${a.id}`, input()],
				['POST', `/pegawai/${a.id}/foto`, fotoForm(PNG)]
			] as const) {
				expect((await call(app, path, { method, cookie, body })).status).toBe(403);
			}
		}
		expect((await call(app, '/pegawai')).status).toBe(401);
	});

	test('profil: hanya no. telp & alamat sendiri yang berubah (PGW-07)', async () => {
		const { app, cookie, addAndLogin } = await setup();
		const a = await addAndLogin();
		const b = await addAndLogin({ nip: NIP_B, nama: 'Siti Aminah' });
		const res = await call(app, '/me/profil', {
			method: 'PATCH',
			cookie: a.cookie,
			body: {
				noTelp: '081234567890',
				alamat: 'Jl. <b>Melati</b>\nNo. 2',
				nama: 'Diretas',
				role: 'admin'
			}
		});
		expect(res.json).toMatchObject({
			nama: 'Budi Santoso',
			role: 'pegawai',
			noTelp: '081234567890',
			alamat: 'Jl. <b>Melati</b>\nNo. 2'
		});
		expect((await call(app, '/me/profil', { cookie: b.cookie })).json).toMatchObject({
			nama: 'Siti Aminah',
			noTelp: null
		});
		// admin tidak punya data pegawai
		expect((await call(app, '/me/profil', { cookie })).status).toBe(404);
	});

	describe('foto (PGW-04, SEC-14)', () => {
		const fetchFoto = (app: ReturnType<typeof makeApp>, id: number, cookie: string) =>
			fetch(`http://127.0.0.1:${app.server!.port}/api/v1/pegawai/${id}/foto`, {
				headers: { cookie }
			});
		const stored = () => readdir(join(TEST_STORAGE, 'foto')).catch(() => [] as string[]);

		test('unggah, ambil, ganti (berkas lama terhapus)', async () => {
			const { app, cookie, add } = await setup();
			const { id } = (await add()).json;
			const before = (await stored()).length;
			const up = await call(app, `/pegawai/${id}/foto`, {
				cookie,
				body: fotoForm(PNG, '../../jahat.html', 'text/html')
			});
			expect(up.status).toBe(200);
			expect(up.json.fotoUrl).toStartWith(`/api/v1/pegawai/${id}/foto?v=`);

			const res = await fetchFoto(app, id, cookie);
			expect(res.headers.get('content-type')).toBe('image/png');
			expect(res.headers.get('x-content-type-options')).toBe('nosniff');
			expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);

			await call(app, `/pegawai/${id}/foto`, { cookie, body: fotoForm(PNG) });
			expect((await stored()).length).toBe(before + 1);
		});

		test('berkas palsu, kosong, terlalu besar, atau tidak ada → 422', async () => {
			const { app, cookie, add } = await setup();
			const { id } = (await add()).json;
			const big = new Uint8Array(FOTO_MAX_BYTES + 1);
			big.set(PNG);
			const svg = new TextEncoder().encode('<svg onload="alert(1)"/>');
			for (const body of [
				fotoForm(svg, 'foto.png'),
				fotoForm(new Uint8Array()),
				fotoForm(big),
				new FormData()
			]) {
				const res = await call(app, `/pegawai/${id}/foto`, { cookie, body });
				expect(res.status).toBe(422);
				expect(res.json.error.fields.foto).toBeString();
			}
			expect((await call(app, '/pegawai/99999/foto', { cookie, body: fotoForm(PNG) })).status).toBe(
				404
			);
		});

		test('pegawai melihat fotonya sendiri, bukan milik orang lain (404); pimpinan boleh', async () => {
			const { app, cookie, addAndLogin } = await setup();
			const a = await addAndLogin();
			const b = await addAndLogin({ nip: NIP_B, role: 'pimpinan' });
			expect((await call(app, '/me/foto', { cookie: a.cookie, body: fotoForm(PNG) })).status).toBe(
				200
			);
			await call(app, `/pegawai/${b.id}/foto`, { cookie, body: fotoForm(PNG) });

			expect((await fetchFoto(app, a.id, a.cookie)).status).toBe(200);
			expect((await fetchFoto(app, b.id, a.cookie)).status).toBe(404);
			expect((await fetchFoto(app, a.id, b.cookie)).status).toBe(200);
			expect((await fetchFoto(app, a.id, '')).status).toBe(401);
		});
	});
});
