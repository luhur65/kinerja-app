import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { FOTO_MAX_BYTES, LAMPIRAN_MAX_BYTES } from '@kinerja/shared';
import { AppError } from './errors';

type Ext = 'jpg' | 'png' | 'webp' | 'pdf';

const MIME: Record<Ext, string> = {
	jpg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	pdf: 'application/pdf'
};

/** Tentukan jenis berkas dari isi berkas, bukan dari nama atau Content-Type klien (SEC-14). */
export function detectType(b: Uint8Array): Ext | null {
	const at = (offset: number, ...bytes: number[]) => bytes.every((v, i) => b[offset + i] === v);
	if (at(0, 0xff, 0xd8, 0xff)) return 'jpg';
	if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
	// "RIFF" .... "WEBP"
	if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'webp';
	// "%PDF-"
	if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return 'pdf';
	return null;
}

interface StorageOptions {
	/** Nama field form, sekaligus nama subfolder */
	field: string;
	label: string;
	maxBytes: number;
	accept: readonly Ext[];
	acceptLabel: string;
	cacheControl: string;
}

/** Penyimpanan berkas unggahan di disk lokal, di luar folder publik. */
function createStorage(root: string, opt: StorageOptions) {
	const dir = join(root, opt.field);
	const invalid = (message: string) =>
		new AppError(422, 'VALIDATION', message, { [opt.field]: message });
	return {
		/** Validasi lalu simpan dengan nama acak; mengembalikan nama berkas. */
		async save(file: File): Promise<string> {
			if (file.size === 0) throw invalid(`Pilih berkas ${opt.label.toLowerCase()} terlebih dahulu`);
			if (file.size > opt.maxBytes) {
				throw invalid(
					`Ukuran ${opt.label.toLowerCase()} maksimal ${opt.maxBytes / 1024 / 1024} MB`
				);
			}
			const bytes = new Uint8Array(await file.arrayBuffer());
			const ext = detectType(bytes);
			if (!ext || !opt.accept.includes(ext)) {
				throw invalid(`${opt.label} harus berupa ${opt.acceptLabel}`);
			}
			await mkdir(dir, { recursive: true });
			const name = `${crypto.randomUUID()}.${ext}`;
			await Bun.write(join(dir, name), bytes);
			return name;
		},
		async remove(name: string): Promise<void> {
			await unlink(join(dir, name)).catch(() => undefined);
		},
		async respond(name: string, filename?: string): Promise<Response | null> {
			const file = Bun.file(join(dir, name));
			if (!(await file.exists())) return null;
			return new Response(file, {
				headers: {
					'content-type': MIME[name.split('.').pop() as Ext],
					'x-content-type-options': 'nosniff',
					'cache-control': opt.cacheControl,
					...(filename && {
						'content-disposition': `inline; filename="${filename}.${name.split('.').pop()}"`
					})
				}
			});
		}
	};
}

export type FileStorage = ReturnType<typeof createStorage>;

export const createFotoStorage = (root: string) =>
	createStorage(root, {
		field: 'foto',
		label: 'Foto',
		maxBytes: FOTO_MAX_BYTES,
		accept: ['jpg', 'png', 'webp'],
		acceptLabel: 'gambar JPG, PNG, atau WebP',
		// URL foto memuat versi (`?v=`), jadi aman di-cache di browser pengguna
		cacheControl: 'private, max-age=86400'
	});

export const createLampiranStorage = (root: string) =>
	createStorage(root, {
		field: 'lampiran',
		label: 'Lampiran',
		maxBytes: LAMPIRAN_MAX_BYTES,
		accept: ['pdf', 'jpg', 'png', 'webp'],
		acceptLabel: 'PDF atau gambar JPG, PNG, WebP',
		cacheControl: 'private, no-store'
	});
