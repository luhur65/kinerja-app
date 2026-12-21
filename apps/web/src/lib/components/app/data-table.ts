import type { Snippet } from 'svelte';

export interface Column<T> {
	key: string;
	label: string;
	/** class untuk sel & header (mis. lebar, perataan, sembunyi di mobile) */
	class?: string;
	/** Isi sel kustom; bila tidak ada dipakai `value(row)` */
	cell?: Snippet<[T]>;
	value?: (row: T) => string | number | null | undefined;
}
