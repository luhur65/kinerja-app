import {
	INSTANSI,
	PREDIKAT_LABEL,
	STATUS_KINERJA_LABEL,
	formatTanggal,
	formatTanggalWaktu,
	namaPeriode,
	toWib,
	type LaporanCetak,
	type Penandatangan,
	type RekapCetak
} from '@kinerja/shared';
import { STIMULSOFT_LICENSE_KEY } from '$app/env/private';

/** Data untuk template .mrt: sumber `Info` (satu baris) dan `Kinerja` atau `Rekap`. */
export interface DataCetak {
	template: 'laporan-kinerja' | 'rekap-kinerja';
	namaBerkas: string;
	jumlah: number;
	license: string;
	data: Record<string, Record<string, string | number>[]>;
}

export interface Periode {
	bulan: string;
	tahun: string;
}

/** Tanpa `tahun` di URL berarti baru dibuka: tampilkan bulan berjalan. */
export function readPeriode(sp: URLSearchParams): Periode & { tahunIni: number } {
	const [tahunIni, bulanIni] = toWib(new Date()).tanggal.split('-').map(Number) as [number, number];
	return {
		bulan: sp.has('tahun') ? (sp.get('bulan') ?? '') : String(bulanIni),
		tahun: sp.get('tahun') || String(tahunIni),
		tahunIni
	};
}

export function readFilter(sp: URLSearchParams) {
	const { bulan, tahun } = readPeriode(sp);
	return {
		bulan: bulan || undefined,
		tahun,
		pegawai: sp.get('pegawai') || undefined,
		wilayah: sp.get('wilayah') || undefined,
		status: sp.get('status') || undefined
	};
}

interface Kop {
	periode: Periode;
	saringan: string;
	pencetak: string;
	pimpinan: Penandatangan | null;
	/** Diisi bila laporan hanya untuk satu pegawai: ikut menandatangani */
	pegawai?: Penandatangan;
}

const TITIK = '........................................';

function info(judul: string, kop: Kop): Record<string, string>[] {
	const now = new Date();
	const { bulan, tahun } = kop.periode;
	return [
		{
			instansi: INSTANSI,
			judul,
			periode: namaPeriode(Number(tahun), Number(bulan) || undefined),
			saringan: kop.saringan,
			dicetak: `Dicetak ${formatTanggalWaktu(now)} oleh ${kop.pencetak}`,
			tanggal_ttd: formatTanggal(now),
			kiri_nama: kop.pimpinan?.nama ?? TITIK,
			kiri_nip: `NIP ${kop.pimpinan?.nip ?? ''}`,
			kanan_judul: kop.pegawai ? 'Pegawai yang bersangkutan' : 'Petugas',
			kanan_nama: kop.pegawai?.nama ?? TITIK,
			kanan_nip: `NIP ${kop.pegawai?.nip ?? ''}`
		}
	];
}

const slug = ({ tahun, bulan }: Periode) => (bulan ? `${tahun}-${bulan.padStart(2, '0')}` : tahun);

export function cetakKinerja({ baris }: LaporanCetak, kop: Kop): DataCetak {
	return {
		template: 'laporan-kinerja',
		namaBerkas: `laporan-kinerja-${slug(kop.periode)}${kop.pegawai ? `-${kop.pegawai.nip}` : ''}`,
		jumlah: baris.length,
		license: STIMULSOFT_LICENSE_KEY,
		data: {
			Info: info('LAPORAN KINERJA PEGAWAI', kop),
			Kinerja: baris.map((r, i) => {
				const waktu = toWib(r.tanggal).waktu.replace(':', '.');
				return {
					no: String(i + 1),
					tanggal: `${formatTanggal(r.tanggal)}\n${waktu} WIB`,
					pegawai: `${r.pegawai.nama}\n${r.pegawai.nip}`,
					uraian: r.deskripsiPekerjaan,
					hasil: r.hasilPekerjaan,
					status: STATUS_KINERJA_LABEL[r.status],
					evaluasi: r.predikat ? PREDIKAT_LABEL[r.predikat] : '-'
				};
			})
		}
	};
}

export function cetakRekap({ rekap }: RekapCetak, kop: Kop): DataCetak {
	return {
		template: 'rekap-kinerja',
		namaBerkas: `rekap-kinerja-${slug(kop.periode)}`,
		jumlah: rekap.length,
		license: STIMULSOFT_LICENSE_KEY,
		data: {
			Info: info('REKAP KINERJA PEGAWAI', kop),
			Rekap: rekap.map((r, i) => ({
				no: i + 1,
				pegawai: `${r.pegawai.nama}\n${r.pegawai.nip}`,
				wilayah: r.pegawai.wilayahBinaan ?? '-',
				total: r.total,
				...r.status,
				...r.predikat
			}))
		}
	};
}
