/** Pola LIKE "mengandung" dengan escape %, _ dan \ dari input pengguna. */
export function containsPattern(value: string): string {
	return `%${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
