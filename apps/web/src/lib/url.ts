/** URL halaman saat ini dengan query diganti (nilai kosong/null dihapus). */
export function withQuery(
	url: Pick<URL, 'href'>,
	changes: Record<string, string | number | null | undefined>
): string {
	const next = new URL(url.href);
	for (const [key, value] of Object.entries(changes)) {
		if (value === null || value === undefined || value === '') next.searchParams.delete(key);
		else next.searchParams.set(key, String(value));
	}
	const qs = next.searchParams.toString();
	return `${next.pathname}${qs ? `?${qs}` : ''}`;
}

/** Nomor halaman yang ditampilkan: 1 … 4 5 [6] 7 8 … 20 */
export function pageWindow(current: number, total: number, radius = 1): (number | 'gap')[] {
	const pages = new Set<number>([1, total]);
	for (let p = current - radius; p <= current + radius; p++) {
		if (p >= 1 && p <= total) pages.add(p);
	}
	const sorted = [...pages].sort((a, b) => a - b);
	const out: (number | 'gap')[] = [];
	for (const p of sorted) {
		const prev = out.at(-1);
		if (typeof prev === 'number' && p - prev > 1) out.push('gap');
		out.push(p);
	}
	return out;
}
