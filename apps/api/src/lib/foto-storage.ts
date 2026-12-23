import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { FOTO_MAX_BYTES } from '@kinerja/shared';
import { AppError } from './errors';

type Ext = 'jpg' | 'png' | 'webp';

const MIME: Record<Ext, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Tentukan jenis gambar dari isi berkas, bukan dari nama atau Content-Type klien (SEC-14). */
export function detectImage(b: Uint8Array): Ext | null {
	const at = (offset: number, ...bytes: number[]) => bytes.every((v, i) => b[offset + i] === v);
	if (at(0, 0xff, 0xd8, 0xff)) return 'jpg';
	if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
	// "RIFF" .... "WEBP"
	if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'webp';
	return null;
}

function invalid(message: string): AppError {
	return new AppError(422, 'VALIDATION', message, { foto: message });
}

/** Penyimpanan foto di disk lokal, di luar folder publik. */
export function createFotoStorage(root: string) {
	const dir = join(root, 'foto');
	return {
		/** Validasi lalu simpan dengan nama acak; mengembalikan nama berkas. */
		async save(file: File): Promise<string> {
			if (file.size === 0) throw invalid('Pilih berkas foto terlebih dahulu');
			if (file.size > FOTO_MAX_BYTES) throw invalid('Ukuran foto maksimal 2 MB');
			const bytes = new Uint8Array(await file.arrayBuffer());
			const ext = detectImage(bytes);
			if (!ext) throw invalid('Foto harus berupa gambar JPG, PNG, atau WebP');
			await mkdir(dir, { recursive: true });
			const name = `${crypto.randomUUID()}.${ext}`;
			await Bun.write(join(dir, name), bytes);
			return name;
		},
		async remove(name: string): Promise<void> {
			await unlink(join(dir, name)).catch(() => undefined);
		},
		async respond(name: string): Promise<Response | null> {
			const file = Bun.file(join(dir, name));
			if (!(await file.exists())) return null;
			return new Response(file, {
				headers: {
					'content-type': MIME[name.split('.').pop() as Ext],
					'x-content-type-options': 'nosniff',
					// URL memuat versi (`?v=`), jadi aman di-cache; `private` = hanya di browser pengguna
					'cache-control': 'private, max-age=86400'
				}
			});
		}
	};
}

export type FotoStorage = ReturnType<typeof createFotoStorage>;
