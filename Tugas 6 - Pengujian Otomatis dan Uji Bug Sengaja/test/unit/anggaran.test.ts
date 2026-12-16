// Tes unit fungsi perhitungan anggaran (services/anggaran.ts). Fungsinya
// murni, jadi setiap tes cukup memanggil fungsi dan membandingkan hasilnya.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBANG_WASPADA,
  jumlahHari,
  persenTerpakai,
  ringkasBulanan,
  sisaAnggaran,
  statusAnggaran,
  totalPerKategori,
} from '../../src/services/anggaran.ts';

describe('sisaAnggaran', () => {
  test('batas dikurangi terpakai', () => {
    assert.equal(sisaAnggaran(1_000_000, 250_000), 750_000);
    assert.equal(sisaAnggaran(1_000_000, 0), 1_000_000);
  });
  test('tepat habis = 0, lewat batas = negatif sebesar kelebihannya', () => {
    assert.equal(sisaAnggaran(200_000, 200_000), 0);
    assert.equal(sisaAnggaran(200_000, 250_000), -50_000);
  });
});

describe('persenTerpakai', () => {
  test('dibulatkan ke 2 desimal', () => {
    assert.equal(persenTerpakai(1_500_000, 1_250_000), 83.33);
    assert.equal(persenTerpakai(3, 2), 66.67);
    assert.equal(persenTerpakai(400_000, 150_000), 37.5);
  });
  test('0% saat belum ada pengeluaran, boleh lebih dari 100%', () => {
    assert.equal(persenTerpakai(100_000, 0), 0);
    assert.equal(persenTerpakai(200_000, 250_000), 125);
  });
});

describe('statusAnggaran: batas tiap status', () => {
  // Batas 1.000.000: ambang waspada tepat di 800.000.
  const kasus: [number, string, string][] = [
    [0, 'aman', 'belum ada pengeluaran'],
    [799_999, 'aman', 'satu rupiah sebelum 80%'],
    [800_000, 'waspada', `tepat ${AMBANG_WASPADA}%`],
    [999_999, 'waspada', 'satu rupiah sebelum habis'],
    [1_000_000, 'waspada', 'tepat 100% masih waspada, belum lewat'],
    [1_000_001, 'lewat', 'satu rupiah melewati batas'],
  ];
  for (const [terpakai, status, alasan] of kasus) {
    test(`${terpakai.toLocaleString('id-ID')} dari 1.000.000 -> ${status} (${alasan})`, () => {
      assert.equal(statusAnggaran(1_000_000, terpakai), status);
    });
  }

  test('status tidak ikut pembulatan tampilan: 79,996% tampil 80 tetapi tetap aman', () => {
    assert.equal(persenTerpakai(1_000_000, 799_960), 80);
    assert.equal(statusAnggaran(1_000_000, 799_960), 'aman');
  });

  test('batas kecil yang 80%-nya bukan bilangan bulat (batas 3, ambang 2,4)', () => {
    assert.equal(statusAnggaran(3, 2), 'aman');
    assert.equal(statusAnggaran(3, 3), 'waspada');
  });
});

describe('fungsi hitung menolak masukan yang tidak masuk akal', () => {
  const fungsi = { sisaAnggaran, persenTerpakai, statusAnggaran };
  for (const [nama, fn] of Object.entries(fungsi)) {
    test(`${nama}: batas 0, batas negatif, pecahan, NaN, dan terpakai negatif -> RangeError`, () => {
      assert.throws(() => fn(0, 100), RangeError); // juga mencegah pembagian dengan nol
      assert.throws(() => fn(-1_000, 100), RangeError);
      assert.throws(() => fn(1_000.5, 100), RangeError);
      assert.throws(() => fn(Number.NaN, 100), RangeError);
      assert.throws(() => fn(1_000, -1), RangeError);
    });
  }
});

describe('jumlahHari', () => {
  test('bulan 31, 30, dan 28 hari', () => {
    assert.equal(jumlahHari('2026-12'), 31);
    assert.equal(jumlahHari('2026-04'), 30);
    assert.equal(jumlahHari('2026-02'), 28);
  });
  test('aturan kabisat: 2028 kabisat, 2100 tidak, 2000 kabisat', () => {
    assert.equal(jumlahHari('2028-02'), 29);
    assert.equal(jumlahHari('2100-02'), 28);
    assert.equal(jumlahHari('2000-02'), 29);
  });
  test('format bulan yang salah -> RangeError', () => {
    for (const bulan of ['2026-13', '2026-00', '2026-2', '']) {
      assert.throws(() => jumlahHari(bulan), RangeError, bulan);
    }
  });
});

describe('totalPerKategori', () => {
  test('menjumlahkan per kategori', () => {
    const total = totalPerKategori([
      { kategori: 'makan', jumlah: 10_000 },
      { kategori: 'kos', jumlah: 500_000 },
      { kategori: 'makan', jumlah: 15_000 },
    ]);
    assert.deepEqual(Object.fromEntries(total), { makan: 25_000, kos: 500_000 });
  });
  test('daftar kosong -> tidak ada kategori', () => {
    assert.equal(totalPerKategori([]).size, 0);
  });
  test('jumlah 0 atau negatif -> RangeError', () => {
    assert.throws(() => totalPerKategori([{ kategori: 'makan', jumlah: 0 }]), RangeError);
    assert.throws(() => totalPerKategori([{ kategori: 'makan', jumlah: -5 }]), RangeError);
  });
});

describe('ringkasBulanan', () => {
  const anggaran = [
    { kategori: 'hiburan', bulan: '2026-12', batas: 200_000 },
    { kategori: 'makan', bulan: '2026-12', batas: 1_000_000 },
  ] as const;
  const pengeluaran = [
    { kategori: 'makan', jumlah: 500_000, tanggal: '2026-12-01' },
    { kategori: 'makan', jumlah: 300_000, tanggal: '2026-12-20' },
    { kategori: 'hiburan', jumlah: 250_000, tanggal: '2026-12-10' },
    { kategori: 'pendidikan', jumlah: 100_000, tanggal: '2026-12-05' },
  ] as const;

  test('ringkasan lengkap: per kategori, total, jumlah transaksi, rata-rata harian', () => {
    assert.deepEqual(ringkasBulanan('2026-12', anggaran, pengeluaran), {
      bulan: '2026-12',
      // Urutan mengikuti daftar KATEGORI, bukan urutan masukan.
      kategori: [
        { kategori: 'makan', batas: 1_000_000, terpakai: 800_000, sisa: 200_000, persen: 80, status: 'waspada' },
        { kategori: 'pendidikan', batas: null, terpakai: 100_000, sisa: null, persen: null, status: 'tanpa-anggaran' },
        { kategori: 'hiburan', batas: 200_000, terpakai: 250_000, sisa: -50_000, persen: 125, status: 'lewat' },
      ],
      // Total terpakai mencakup pendidikan yang tidak punya anggaran.
      total: { batas: 1_200_000, terpakai: 1_150_000, sisa: 50_000, persen: 95.83, status: 'waspada' },
      jumlahTransaksi: 4,
      rataRataHarian: 37_097, // 1.150.000 / 31 = 37.096,77
    });
  });

  test('data bulan lain diabaikan walaupun ikut dikirim', () => {
    const r = ringkasBulanan(
      '2026-12',
      [...anggaran, { kategori: 'kos', bulan: '2026-11', batas: 999 }],
      [
        ...pengeluaran,
        { kategori: 'makan', jumlah: 7_000, tanggal: '2026-11-30' },
        { kategori: 'kos', jumlah: 9_000, tanggal: '2027-01-01' },
      ],
    );
    assert.equal(r.jumlahTransaksi, 4);
    assert.equal(r.total.terpakai, 1_150_000);
    assert.equal(r.kategori.some((k) => k.kategori === 'kos'), false);
  });

  test('anggaran tanpa pengeluaran tetap muncul dengan terpakai 0', () => {
    const r = ringkasBulanan('2026-12', [{ kategori: 'kos', bulan: '2026-12', batas: 1_200_000 }], []);
    assert.deepEqual(r.kategori, [
      { kategori: 'kos', batas: 1_200_000, terpakai: 0, sisa: 1_200_000, persen: 0, status: 'aman' },
    ]);
  });

  test('bulan kosong: tanpa kategori, total tanpa-anggaran, rata-rata 0 (bukan NaN)', () => {
    assert.deepEqual(ringkasBulanan('2026-12', [], []), {
      bulan: '2026-12',
      kategori: [],
      total: { batas: null, terpakai: 0, sisa: null, persen: null, status: 'tanpa-anggaran' },
      jumlahTransaksi: 0,
      rataRataHarian: 0,
    });
  });

  test('rata-rata harian dibagi jumlah hari bulan itu, termasuk Februari kabisat', () => {
    const satu = (tanggal: string) => [{ kategori: 'makan' as const, jumlah: 290_000, tanggal }];
    assert.equal(ringkasBulanan('2028-02', [], satu('2028-02-29')).rataRataHarian, 10_000);
    assert.equal(ringkasBulanan('2026-02', [], satu('2026-02-28')).rataRataHarian, 10_357);
  });

  test('bulan tidak valid -> RangeError', () => {
    assert.throws(() => ringkasBulanan('2026-13', [], []), RangeError);
  });
});
