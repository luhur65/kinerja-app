/** Ambil nilai teks dari FormData; selain string (mis. File) dianggap kosong. */
export function formString(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

/** Error per-field untuk `fail()` dengan tipe yang konsisten di semua cabang. */
export function fieldErrors(fields: Record<string, string> = {}): Record<string, string> {
	return fields;
}
