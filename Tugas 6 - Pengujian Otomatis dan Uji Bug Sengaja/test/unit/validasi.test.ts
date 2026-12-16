// Tes unit fungsi validasi. Tidak ada server dan basis data: setiap fungsi
// dipanggil langsung dengan masukan mentah seperti yang dikirim klien.
// Banyak kasus diambil tepat di batas (nilai terakhir yang diterima dan nilai
// pertama yang ditolak), karena di situlah salah operator biasanya bersembunyi.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCredentials } from '../../src/validators/credentials.ts';
import {
  CATATAN_MAKS,
  isBulanValid,
  isTanggalValid,
  isUangValid,
  parseId,
  UANG_MAKS,
  validateAnggaran,
  validatePengeluaran,
} from '../../src/validators/keuangan.ts';

describe('isTanggalValid', () => {
  const diterima = [
    ['2026-12-16', 'tanggal biasa'],
    ['2026-01-31', 'hari terakhir Januari'],
    ['2028-02-29', '29 Februari di tahun kabisat'],
    ['2000-02-29', 'tahun abad yang habis dibagi 400 tetap kabisat'],
  ];
  for (const [tanggal, alasan] of diterima) {
    test(`menerima ${tanggal} (${alasan})`, () => assert.equal(isTanggalValid(tanggal), true));
  }

  const ditolak: [unknown, string][] = [
    ['2026-02-29', '29 Februari bukan tahun kabisat'],
    ['2026-02-30', 'Date.parse menerima ini sebagai 2 Maret'],
    ['1900-02-29', 'tahun abad yang tidak habis dibagi 400 bukan kabisat'],
    ['2026-04-31', 'April hanya 30 hari'],
    ['2026-13-01', 'bulan 13'],
    ['2026-00-10', 'bulan 00'],
    ['2026-12-00', 'hari 00'],
    ['2026-1-5', 'tanpa nol di depan'],
    ['16-12-2026', 'urutan DD-MM-YYYY'],
    ['2026-12-16T00:00:00Z', 'ada jamnya'],
    ['', 'string kosong'],
    [20261216, 'angka, bukan string'],
    [null, 'null'],
    [undefined, 'tidak dikirim'],
  ];
  for (const [tanggal, alasan] of ditolak) {
    test(`menolak ${JSON.stringify(tanggal)} (${alasan})`, () => assert.equal(isTanggalValid(tanggal), false));
  }
});

describe('isBulanValid', () => {
  test('menerima bulan 01 dan 12', () => {
    assert.equal(isBulanValid('2026-01'), true);
    assert.equal(isBulanValid('2026-12'), true);
  });
  test('menolak bulan di luar 01–12, format lain, dan bukan string', () => {
    for (const bulan of ['2026-00', '2026-13', '2026-1', '202612', '2026-12-01', 'Des 2026', 202612, null]) {
      assert.equal(isBulanValid(bulan), false, `seharusnya ditolak: ${JSON.stringify(bulan)}`);
    }
  });
});

describe('isUangValid', () => {
  test('menerima batas bawah 1 dan batas atas UANG_MAKS', () => {
    assert.equal(isUangValid(1), true);
    assert.equal(isUangValid(UANG_MAKS), true);
  });
  test('menolak 0, negatif, dan satu rupiah di atas UANG_MAKS', () => {
    assert.equal(isUangValid(0), false);
    assert.equal(isUangValid(-1), false);
    assert.equal(isUangValid(UANG_MAKS + 1), false);
  });
  test('menolak pecahan, string angka, NaN, Infinity, boolean, dan null', () => {
    for (const nilai of [1.5, '15000', Number.NaN, Number.POSITIVE_INFINITY, true, null]) {
      assert.equal(isUangValid(nilai), false, `seharusnya ditolak: ${String(nilai)}`);
    }
  });
});

describe('validatePengeluaran', () => {
  const sah = { kategori: 'makan', jumlah: 25_000, tanggal: '2026-12-16', catatan: '  Makan siang  ' };

  test('masukan sah: tanpa galat, catatan dirapikan', () => {
    const { value, errors } = validatePengeluaran(sah);
    assert.deepEqual(errors, {});
    assert.deepEqual(value, { kategori: 'makan', jumlah: 25_000, tanggal: '2026-12-16', catatan: 'Makan siang' });
  });

  test('catatan boleh tidak dikirim dan menjadi string kosong', () => {
    const { catatan, ...tanpaCatatan } = sah;
    const { value, errors } = validatePengeluaran(tanpaCatatan);
    assert.deepEqual(errors, {});
    assert.equal(value.catatan, '');
  });

  test('body bukan objek (null, array, string, undefined): hanya galat body', () => {
    for (const raw of [null, [], 'makan', undefined]) {
      assert.deepEqual(Object.keys(validatePengeluaran(raw).errors), ['body']);
    }
  });

  test('objek kosong: kategori, jumlah, dan tanggal dilaporkan sekaligus', () => {
    assert.deepEqual(Object.keys(validatePengeluaran({}).errors).sort(), ['jumlah', 'kategori', 'tanggal']);
  });

  test('kategori peka huruf besar dan harus dari daftar', () => {
    assert.ok(validatePengeluaran({ ...sah, kategori: 'Makan' }).errors.kategori);
    assert.ok(validatePengeluaran({ ...sah, kategori: 'belanja' }).errors.kategori);
  });

  test('jumlah berupa string angka ditolak, bukan diubah diam-diam', () => {
    const { errors } = validatePengeluaran({ ...sah, jumlah: '25000' });
    assert.deepEqual(Object.keys(errors), ['jumlah']);
  });

  test(`catatan tepat ${CATATAN_MAKS} karakter diterima, ${CATATAN_MAKS + 1} ditolak`, () => {
    assert.deepEqual(validatePengeluaran({ ...sah, catatan: 'x'.repeat(CATATAN_MAKS) }).errors, {});
    assert.ok(validatePengeluaran({ ...sah, catatan: 'x'.repeat(CATATAN_MAKS + 1) }).errors.catatan);
  });

  test('catatan bukan string ditolak', () => {
    assert.ok(validatePengeluaran({ ...sah, catatan: 123 }).errors.catatan);
  });

  test('kolom tambahan yang tidak dikenal diabaikan, tidak ikut ke value', () => {
    const { value, errors } = validatePengeluaran({ ...sah, user_id: 99, id: 5 });
    assert.deepEqual(errors, {});
    assert.equal('user_id' in value, false);
    assert.equal('id' in value, false);
  });
});

describe('validateAnggaran', () => {
  const sah = { kategori: 'kos', bulan: '2026-12', batas: 1_200_000 };

  test('masukan sah: tanpa galat dan nilai apa adanya', () => {
    assert.deepEqual(validateAnggaran(sah), { value: sah, errors: {} });
  });

  test('batas 0 dan negatif ditolak', () => {
    assert.ok(validateAnggaran({ ...sah, batas: 0 }).errors.batas);
    assert.ok(validateAnggaran({ ...sah, batas: -500 }).errors.batas);
  });

  test('bulan berupa tanggal lengkap ditolak', () => {
    assert.deepEqual(Object.keys(validateAnggaran({ ...sah, bulan: '2026-12-01' }).errors), ['bulan']);
  });

  test('objek kosong: ketiga kolom dilaporkan; array: hanya galat body', () => {
    assert.deepEqual(Object.keys(validateAnggaran({}).errors).sort(), ['batas', 'bulan', 'kategori']);
    assert.deepEqual(Object.keys(validateAnggaran([sah]).errors), ['body']);
  });
});

describe('parseId', () => {
  test('menerima bilangan bulat positif', () => {
    assert.equal(parseId('1'), 1);
    assert.equal(parseId('42'), 42);
  });
  test('menolak 0, negatif, pecahan, notasi ilmiah, spasi, teks, dan di luar batas aman', () => {
    for (const raw of ['0', '-1', '1.5', '1e3', ' 1', 'abc', '', undefined, '9007199254740992']) {
      assert.equal(parseId(raw), null, `seharusnya null: ${JSON.stringify(raw)}`);
    }
  });
});

describe('validateCredentials', () => {
  const ok = (username: string, password: string) =>
    Object.keys(validateCredentials({ username, password }).errors);

  test('nama pengguna 3 dan 30 karakter diterima; 2 dan 31 ditolak', () => {
    assert.deepEqual(ok('abc', 'sandi-aman-1'), []);
    assert.deepEqual(ok('a'.repeat(30), 'sandi-aman-1'), []);
    assert.deepEqual(ok('ab', 'sandi-aman-1'), ['username']);
    assert.deepEqual(ok('a'.repeat(31), 'sandi-aman-1'), ['username']);
  });

  test('nama pengguna dengan spasi atau karakter lain ditolak', () => {
    assert.deepEqual(ok('budi santoso', 'sandi-aman-1'), ['username']);
    assert.deepEqual(ok('budi@kampus', 'sandi-aman-1'), ['username']);
  });

  test('sandi 8 karakter diterima, 7 ditolak', () => {
    assert.deepEqual(ok('budi', '12345678'), []);
    assert.deepEqual(ok('budi', '1234567'), ['password']);
  });

  test('batas sandi dihitung dalam byte UTF-8, bukan karakter', () => {
    // "é" = 2 byte. 36 × "é" = 72 byte (pas), 37 × "é" = 74 byte (lewat)
    // walaupun hanya 37 karakter.
    assert.deepEqual(ok('budi', 'é'.repeat(36)), []);
    assert.deepEqual(ok('budi', 'é'.repeat(37)), ['password']);
  });

  test('body bukan objek dan tipe yang salah ditolak', () => {
    assert.deepEqual(Object.keys(validateCredentials(null).errors), ['body']);
    assert.deepEqual(
      Object.keys(validateCredentials({ username: 123, password: 12345678 }).errors).sort(),
      ['password', 'username'],
    );
  });
});
