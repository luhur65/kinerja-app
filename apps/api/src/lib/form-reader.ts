import { AppError } from './errors';

/** Kumpulkan semua kesalahan sekaligus agar form bisa menandai setiap field. */
export class FormReader {
	readonly errors: Record<string, string> = {};
	constructor(private readonly input: object) {}

	private raw(field: string): string {
		const value = (this.input as Record<string, unknown>)[field];
		// Form HTML mengirim baris baru sebagai CRLF; samakan ke LF
		return typeof value === 'string' ? value.replaceAll('\r\n', '\n').trim() : '';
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
	/** Teks wajib beberapa baris; baris baru dipertahankan. */
	requiredText(field: string, label: string, max: number): string {
		const value = this.text(field, label, max);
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
