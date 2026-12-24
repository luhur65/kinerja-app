import type { Predikat, StatusKinerja } from './enums';
import type { PegawaiRingkas } from './kinerja';
import { NAMA_BULAN } from './wib';

export const INSTANSI = 'UPT BP3 Wilayah IX';

/** Batas baris satu kali cetak agar browser (terutama HP) tidak kehabisan memori. */
export const LAPORAN_MAX_BARIS = 2000;

export interface LaporanOpsi {
	pegawai: { id: number; nip: string; nama: string }[];
	wilayah: { id: number; nama: string }[];
}

export interface RekapItem {
	pegawai: PegawaiRingkas & { wilayahId: number | null };
	total: number;
	status: Record<StatusKinerja, number>;
	predikat: Record<Predikat, number>;
}

export interface Penandatangan {
	nama: string;
	nip: string;
}

export interface LaporanBaris {
	kode: string;
	tanggal: string;
	pegawai: PegawaiRingkas;
	deskripsiPekerjaan: string;
	hasilPekerjaan: string;
	status: StatusKinerja;
	predikat: Predikat | null;
}

export interface LaporanCetak {
	baris: LaporanBaris[];
	/** Pimpinan aktif; null bila tidak ada atau lebih dari satu */
	pimpinan: Penandatangan | null;
}

export interface RekapCetak {
	rekap: RekapItem[];
	pimpinan: Penandatangan | null;
}

/** "Maret 2026" atau "Tahun 2026" */
export function namaPeriode(tahun: number, bulan?: number): string {
	return bulan ? `${NAMA_BULAN[bulan - 1]} ${tahun}` : `Tahun ${tahun}`;
}
