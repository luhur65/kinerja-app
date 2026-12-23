/** Master data (MST-01). Kunci dipakai di URL API (`/master/:entity`) dan web. */
export const MASTER_ENTITIES = ['jabatan', 'pangkat', 'golongan', 'wilayah'] as const;
export type MasterEntity = (typeof MASTER_ENTITIES)[number];

export const MASTER_CONFIG: Record<
	MasterEntity,
	{ label: string; prefix: string; namaMax: number; hasRegion: boolean }
> = {
	jabatan: { label: 'Jabatan', prefix: 'JAB', namaMax: 150, hasRegion: false },
	pangkat: { label: 'Pangkat', prefix: 'PKT', namaMax: 150, hasRegion: false },
	golongan: { label: 'Golongan', prefix: 'GOL', namaMax: 50, hasRegion: false },
	wilayah: { label: 'Wilayah Binaan', prefix: 'WIL', namaMax: 150, hasRegion: true }
};

export interface MasterItem {
	id: number;
	kode: string;
	nama: string;
	/** Khusus wilayah; selalu null untuk entitas lain */
	kecamatan: string | null;
	kabupaten: string | null;
	kodePos: string | null;
	/** Jumlah pegawai yang memakai data ini (termasuk yang nonaktif) */
	jumlahPegawai: number;
}

export function isMasterEntity(value: string): value is MasterEntity {
	return (MASTER_ENTITIES as readonly string[]).includes(value);
}
