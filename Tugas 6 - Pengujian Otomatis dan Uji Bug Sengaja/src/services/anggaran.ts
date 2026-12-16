import { KATEGORI, type Kategori } from '../types.ts';

export const AMBANG_WASPADA = 80;

export type StatusAnggaran = 'aman' | 'waspada' | 'lewat';
export type StatusKategori = StatusAnggaran | 'tanpa-anggaran';

/** Melempar RangeError bila nilai uang bukan bilangan bulat yang sah. */
function pastikanUang(nama: string, nilai: number, { bolehNol }: { bolehNol: boolean }): void {
  if (!Number.isSafeInteger(nilai) || nilai < 0 || (!bolehNol && nilai === 0)) {
    throw new RangeError(
      `${nama} harus bilangan bulat ${bolehNol ? '>= 0' : '> 0'}, diterima ${nilai}.`,
    );
  }
}

/** Sisa anggaran; negatif berarti sudah lewat batas. */
export function sisaAnggaran(batas: number, terpakai: number): number {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  return batas - terpakai;
}

/** Persen anggaran yang terpakai, dibulatkan 2 desimal. */
export function persenTerpakai(batas: number, terpakai: number): number {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  return Math.round((terpakai * 10_000) / batas) / 100;
}

/** Status anggaran: aman (<80%), waspada (80–100%), atau lewat (>100%). */
export function statusAnggaran(batas: number, terpakai: number): StatusAnggaran {
  pastikanUang('batas', batas, { bolehNol: false });
  pastikanUang('terpakai', terpakai, { bolehNol: true });
  if (terpakai > batas) return 'lewat';
  if (terpakai * 100 >= batas * AMBANG_WASPADA) return 'waspada';
  return 'aman';
}

/** Jumlah hari dalam bulan YYYY-MM, termasuk tahun kabisat. */
export function jumlahHari(bulan: string): number {
  const cocok = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(bulan);
  if (!cocok) throw new RangeError(`Bulan harus berformat YYYY-MM, diterima "${bulan}".`);
  return new Date(Date.UTC(Number(cocok[1]), Number(cocok[2]), 0)).getUTCDate();
}

/** Total pengeluaran per kategori. */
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
  rataRataHarian: number;
}

/** Satu baris ringkasan; tanpa batas berarti status tanpa-anggaran. */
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

/** Ringkasan satu bulan: per kategori, total, jumlah transaksi, rata-rata harian. */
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
