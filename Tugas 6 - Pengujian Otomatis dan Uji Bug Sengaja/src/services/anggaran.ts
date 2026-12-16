// Perhitungan anggaran. Semua fungsi di sini MURNI: tidak membaca basis data,
// tidak membaca jam, tidak punya efek samping. Masukan yang sama selalu
// menghasilkan keluaran yang sama, jadi bisa diuji unit tanpa server.
//
// Uang selalu rupiah dalam bilangan bulat. Perbandingan ambang dihitung
// dengan perkalian bilangan bulat (terpakai * 100 >= batas * 80), bukan
// dengan persen yang sudah dibulatkan, supaya status tidak bergantung pada
// pembulatan tampilan: 79,996% ditampilkan 80 tetapi statusnya tetap "aman".
import { KATEGORI, type Kategori } from '../types.ts';

/** Mulai persen ini status berubah dari "aman" menjadi "waspada". */
export const AMBANG_WASPADA = 80;

export type StatusAnggaran = 'aman' | 'waspada' | 'lewat';
export type StatusKategori = StatusAnggaran | 'tanpa-anggaran';

function pastikanUang(nama: string, nilai: number, { bolehNol }: { bolehNol: boolean }): void {
  if (!Number.isSafeInteger(nilai) || nilai < 0 || (!bolehNol && nilai === 0)) {
    throw new RangeError(
      `${nama} harus bilangan bulat ${bolehNol ? '>= 0' : '> 0'}, diterima ${nilai}.`,
    );
  }
}

/** Sisa anggaran. Negatif berarti pengeluaran sudah melewati batas sebesar itu. */
export function sisaAnggaran(batas: number, terpakai: number): number {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  return batas - terpakai;
}

/** Persen anggaran yang terpakai, dibulatkan ke 2 desimal. Bisa lebih dari 100. */
export function persenTerpakai(batas: number, terpakai: number): number {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  return Math.round((terpakai * 10_000) / batas) / 100;
}

/**
 * Status anggaran:
 *   aman     terpakai < 80% batas
 *   waspada  80% <= terpakai <= 100% (tepat habis masih waspada, belum lewat)
 *   lewat    terpakai > batas
 */
export function statusAnggaran(batas: number, terpakai: number): StatusAnggaran {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  if (terpakai > batas) return 'lewat';
  if (terpakai * 100 >= batas * AMBANG_WASPADA) return 'waspada';
  return 'aman';
}

/** Jumlah hari dalam bulan YYYY-MM, memperhitungkan tahun kabisat. */
export function jumlahHari(bulan: string): number {
  const cocok = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(bulan);
  if (!cocok) throw new RangeError(`Bulan harus berformat YYYY-MM, diterima "${bulan}".`);
  // Hari ke-0 bulan berikutnya = hari terakhir bulan ini. Bulan di Date.UTC
  // dimulai dari 0, jadi angka bulan apa adanya sudah menunjuk bulan berikutnya.
  return new Date(Date.UTC(Number(cocok[1]), Number(cocok[2]), 0)).getUTCDate();
}

/** Total pengeluaran per kategori. Kategori tanpa pengeluaran tidak muncul. */
export function totalPerKategori(
  pengeluaran: readonly { kategori: Kategori; jumlah: number }[],
): Map<Kategori, number> {
  const total = new Map<Kategori, number>();
  for (const p of pengeluaran) {
    pastikanUang('jumlah', p.jumlah, { bolehNol: false });
    total.set(p.kategori, (total.get(p.kategori) ?? 0) + p.jumlah);
  }
  return total;
}

export interface BarisRingkasan {
  kategori: Kategori;
  batas: number | null;
  terpakai: number;
  sisa: number | null;
  persen: number | null;
  status: StatusKategori;
}

export interface RingkasanBulanan {
  bulan: string;
  kategori: BarisRingkasan[];
  total: Omit<BarisRingkasan, 'kategori'>;
  jumlahTransaksi: number;
  /** Total terpakai dibagi jumlah hari dalam bulan, dibulatkan ke rupiah. */
  rataRataHarian: number;
}

function baris(batas: number | null, terpakai: number): Omit<BarisRingkasan, 'kategori'> {
  if (batas === null) {
    return { batas: null, terpakai, sisa: null, persen: null, status: 'tanpa-anggaran' };
  }
  return {
    batas,
    terpakai,
    sisa: sisaAnggaran(batas, terpakai),
    persen: persenTerpakai(batas, terpakai),
    status: statusAnggaran(batas, terpakai),
  };
}

/**
 * Ringkasan satu bulan dari daftar anggaran dan pengeluaran.
 *
 * Data dari bulan lain diabaikan walaupun ikut dikirim, jadi fungsi ini tidak
 * bergantung pada pemanggilnya untuk menyaring. Total terpakai mencakup
 * kategori tanpa anggaran, karena uangnya tetap keluar.
 */
export function ringkasBulanan(
  bulan: string,
  anggaran: readonly { kategori: Kategori; bulan: string; batas: number }[],
  pengeluaran: readonly { kategori: Kategori; jumlah: number; tanggal: string }[],
): RingkasanBulanan {
  const hari = jumlahHari(bulan);
  const pengeluaranBulanIni = pengeluaran.filter((p) => p.tanggal.startsWith(`${bulan}-`));
  const batasPerKategori = new Map<Kategori, number>();
  for (const a of anggaran) {
    if (a.bulan === bulan) batasPerKategori.set(a.kategori, a.batas);
  }
  const terpakai = totalPerKategori(pengeluaranBulanIni);

  const kategori = KATEGORI.filter((k) => batasPerKategori.has(k) || terpakai.has(k)).map((k) => ({
    kategori: k,
    ...baris(batasPerKategori.get(k) ?? null, terpakai.get(k) ?? 0),
  }));

  const totalBatas = [...batasPerKategori.values()].reduce((a, b) => a + b, 0);
  const totalTerpakai = [...terpakai.values()].reduce((a, b) => a + b, 0);

  return {
    bulan,
    kategori,
    total: baris(totalBatas > 0 ? totalBatas : null, totalTerpakai),
    jumlahTransaksi: pengeluaranBulanIni.length,
    rataRataHarian: Math.round(totalTerpakai / hari),
  };
}
