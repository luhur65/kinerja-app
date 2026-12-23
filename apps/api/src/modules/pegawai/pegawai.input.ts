import {
	AGAMA,
	JENIS_KELAMIN,
	NIP_LENGTH,
	PENDIDIKAN,
	ROLE_PEGAWAI,
	STATUS_PERKAWINAN,
	TIMEZONE,
	type PegawaiInput
} from '@kinerja/shared';
import { AppError } from '../../lib/errors';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });

function isRealDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const d = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/** Kumpulkan semua kesalahan sekaligus agar form bisa menandai setiap field. */
class Reader {
	readonly errors: Record<string, string> = {};
	constructor(private readonly input: Record<string, string>) {}

	private raw(field: string): string {
		return (this.input[field] ?? '').trim();
	}
	text(field: string, label: string, max: number): string | null {
		const value = this.raw(field);
		if (value.length > max) this.errors[field] = `${label} maksimal ${max} karakter`;
		return value || null;
	}
	required(field: string, label: string, max: number): string {
		const value = this.text(field, label, max)?.replace(/\s+/g, ' ');
		if (!value) this.errors[field] = `${label} wajib diisi`;
		return value ?? '';
	}
	match(field: string, pattern: RegExp, message: string): string | null {
		const value = this.raw(field);
		if (value && !pattern.test(value)) this.errors[field] = message;
		return value || null;
	}
	choice<T extends string>(field: string, label: string, options: readonly T[]): T | null {
		const value = this.raw(field);
		if (!value) return null;
		const found = options.find((o) => o === value);
		if (!found) this.errors[field] = `${label} tidak dikenal`;
		return found ?? null;
	}
	requiredChoice<T extends string>(field: string, label: string, options: readonly T[]): T {
		const value = this.choice(field, label, options);
		if (!value) this.errors[field] ??= `${label} wajib dipilih`;
		return value ?? options[0]!;
	}
	id(field: string, label: string): number | null {
		const value = this.match(field, /^[1-9]\d{0,15}$/, `${label} tidak valid`);
		return value === null ? null : Number(value);
	}
	done(): void {
		if (Object.keys(this.errors).length > 0) {
			throw new AppError(422, 'VALIDATION', 'Periksa kembali isian yang ditandai', this.errors);
		}
	}
}

function readContact(r: Reader) {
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
	const r = new Reader(input);
	const nip = input.nip.replace(/\s/g, '');
	if (!new RegExp(`^\\d{${NIP_LENGTH}}$`).test(nip)) {
		r.errors.nip = `NIP harus ${NIP_LENGTH} angka`;
	}
	const tanggalLahir = input.tanggalLahir.trim() || null;
	if (tanggalLahir && (!isRealDate(tanggalLahir) || tanggalLahir < '1900-01-01')) {
		r.errors.tanggalLahir = 'Tanggal lahir tidak valid';
	} else if (tanggalLahir && tanggalLahir >= today()) {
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
	const r = new Reader(input);
	const values = readContact(r);
	r.done();
	return values;
}
