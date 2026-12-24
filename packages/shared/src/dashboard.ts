import type { Predikat, StatusKinerja } from './enums';
import type { KinerjaAdminListItem, KinerjaListItem, PegawaiRingkas } from './kinerja';

export interface DashboardPeriode {
	bulan: number;
	tahun: number;
}

/** DSB-01 */
export interface DashboardAdmin {
	role: 'admin';
	periode: DashboardPeriode;
	pegawaiAktif: number;
	menunggu: number;
	bulanIni: number;
	belumDievaluasi: number;
	/** Kinerja yang paling lama menunggu verifikasi */
	antrean: KinerjaAdminListItem[];
}

/** DSB-02 */
export interface DashboardPegawai {
	role: 'pegawai';
	periode: DashboardPeriode;
	status: Record<StatusKinerja, number>;
	terakhir: KinerjaListItem[];
	evaluasi: {
		kinerjaKode: string;
		tanggal: string;
		predikat: Predikat;
		hasilEvaluasi: string;
	}[];
}

export interface TrenBulan extends DashboardPeriode {
	total: number;
	status: Record<StatusKinerja, number>;
}

export interface RekapWilayah {
	id: number | null;
	nama: string | null;
	/** Pegawai yang tercakup di rekap bulan ini */
	pegawai: number;
	total: number;
	status: Record<StatusKinerja, number>;
}

/** DSB-03 */
export interface DashboardPimpinan {
	role: 'pimpinan';
	periode: DashboardPeriode;
	/** 12 bulan terakhir, urut lama → baru, bulan kosong bernilai nol */
	tren: TrenBulan[];
	total: number;
	menunggu: number;
	pegawai: number;
	/** Pegawai tanpa satu pun kinerja bulan ini */
	belumInput: number;
	wilayah: RekapWilayah[];
	/** Urut jumlah kinerja diterima, lalu total; hanya yang punya kinerja */
	peringkat: { pegawai: PegawaiRingkas; diterima: number; total: number }[];
}

export type Dashboard = DashboardAdmin | DashboardPegawai | DashboardPimpinan;
