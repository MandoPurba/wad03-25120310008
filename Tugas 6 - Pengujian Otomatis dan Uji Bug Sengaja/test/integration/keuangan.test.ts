import { describe, test as baseTest, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { ensureAdmin } from '../../src/services/admin.ts';
import { startApp } from '../helpers.ts';

/** Tes dengan batas waktu 30 detik. */
const test = (name: string, fn: (t: TestContext) => Promise<void>) =>
  baseTest(name, { timeout: 30_000 }, fn);

/** Aplikasi dengan admin, budi, dan cici yang sudah masuk. */
async function setup(t: TestContext) {
  const api = await startApp(t, (db) => ensureAdmin(db, 'admin', 'sandi-admin-123'));
  await api.register('budi', 'rahasia-budi');
  await api.register('cici', 'rahasia-cici');
  const masuk = async (username: string, password: string) => {
    const { body } = await api.login(username, password);
    return { token: body.token as string, id: body.user.id as number };
  };
  const admin = await masuk('admin', 'sandi-admin-123');
  const budi = await masuk('budi', 'rahasia-budi');
  const cici = await masuk('cici', 'rahasia-cici');

  const keluar = (token: string, body: unknown) => api.call('POST', '/api/pengeluaran', { token, body });
  const anggaran = (token: string, body: unknown) => api.call('PUT', '/api/anggaran', { token, body });
  return { ...api, admin, budi, cici, keluar, anggaran };
}

/** Body pengeluaran kategori makan. */
const makan = (jumlah: number, tanggal = '2026-12-16', catatan = '') => ({
  kategori: 'makan',
  jumlah,
  tanggal,
  catatan,
});

describe('POST /api/pengeluaran', () => {
  test('201 + Location, dan isinya bisa dibaca kembali lewat Location', async (t) => {
    const api = await setup(t);
    const res = await api.keluar(api.budi.token, makan(25_000, '2026-12-16', 'Makan siang'));
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('location'), `/api/pengeluaran/${res.body.id}`);
    assert.deepEqual(
      { ...res.body, id: undefined, createdAt: undefined },
      { id: undefined, kategori: 'makan', jumlah: 25_000, tanggal: '2026-12-16', catatan: 'Makan siang', createdAt: undefined },
    );
    assert.equal('user_id' in res.body, false);

    const dibaca = await api.call('GET', res.headers.get('location')!, { token: api.budi.token });
    assert.equal(dibaca.status, 200);
    assert.deepEqual(dibaca.body, res.body);
  });

  const salah: [string, unknown, string][] = [
    ['jumlah berupa string', makan('25000' as unknown as number), 'jumlah'],
    ['jumlah 0', makan(0), 'jumlah'],
    ['jumlah pecahan', makan(1.5), 'jumlah'],
    ['jumlah di atas 1 miliar', makan(1_000_000_001), 'jumlah'],
    ['tanggal 30 Februari', makan(1_000, '2026-02-30'), 'tanggal'],
    ['kategori tidak dikenal', { ...makan(1_000), kategori: 'judi' }, 'kategori'],
    ['body berupa array', [makan(1_000)], 'body'],
  ];
  for (const [nama, body, kolom] of salah) {
    test(`400 untuk ${nama}, dengan detail kolom "${kolom}", dan tidak ada yang tersimpan`, async (t) => {
      const api = await setup(t);
      const res = await api.keluar(api.budi.token, body);
      assert.equal(res.status, 400);
      assert.equal(res.body.error, 'Data tidak valid.');
      assert.ok(res.body.details[kolom], JSON.stringify(res.body.details));
      assert.deepEqual((await api.call('GET', '/api/pengeluaran', { token: api.budi.token })).body, []);
    });
  }

  test('JSON rusak: 400 dari penangan galat, bukan 500', async (t) => {
    const api = await setup(t);
    const res = await fetch(`${api.base}/api/pengeluaran`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${api.budi.token}` },
      body: '{"kategori": "makan", "jumlah": ',
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'Body bukan JSON yang valid.' });
  });
});

describe('GET dan DELETE /api/pengeluaran', () => {
  test('?bulan= menyaring per bulan, hasil urut tanggal; bulan salah 400', async (t) => {
    const api = await setup(t);
    await api.keluar(api.budi.token, makan(3_000, '2026-12-20', 'Des akhir'));
    await api.keluar(api.budi.token, makan(1_000, '2026-11-30', 'Nov'));
    await api.keluar(api.budi.token, makan(2_000, '2026-12-01', 'Des awal'));
    await api.keluar(api.budi.token, makan(4_000, '2027-01-01', 'Jan'));
    const daftar = async (q: string) => api.call('GET', `/api/pengeluaran${q}`, { token: api.budi.token });

    assert.deepEqual((await daftar('?bulan=2026-12')).body.map((p: { catatan: string }) => p.catatan), [
      'Des awal',
      'Des akhir',
    ]);
    assert.equal((await daftar('')).body.length, 4);
    assert.equal((await daftar('?bulan=2026-13')).status, 400);
    assert.equal((await daftar('?bulan=2026-12-01')).status, 400);
  });

  test('id tidak sah atau tidak ada: 404 untuk GET dan DELETE', async (t) => {
    const api = await setup(t);
    for (const id of ['abc', '0', '-1', '1.5', '1e3', '9999']) {
      const get = await api.call('GET', `/api/pengeluaran/${id}`, { token: api.budi.token });
      const del = await api.call('DELETE', `/api/pengeluaran/${id}`, { token: api.budi.token });
      assert.equal(get.status, 404, `GET ${id}`);
      assert.equal(del.status, 404, `DELETE ${id}`);
    }
  });

  test('DELETE: 204 tanpa isi, lalu 404 bila diulang', async (t) => {
    const api = await setup(t);
    const { body } = await api.keluar(api.budi.token, makan(5_000));
    const hapus = () => api.call('DELETE', `/api/pengeluaran/${body.id}`, { token: api.budi.token });
    const pertama = await hapus();
    assert.equal(pertama.status, 204);
    assert.equal(pertama.body, null);
    assert.equal((await hapus()).status, 404);
    assert.equal((await api.call('GET', `/api/pengeluaran/${body.id}`, { token: api.budi.token })).status, 404);
  });
});

describe('PUT /api/anggaran', () => {
  test('201 saat dibuat, 200 saat batas yang sama diganti, tanpa baris ganda', async (t) => {
    const api = await setup(t);
    const baru = await api.anggaran(api.budi.token, { kategori: 'makan', bulan: '2026-12', batas: 1_000_000 });
    assert.equal(baru.status, 201);
    const ganti = await api.anggaran(api.budi.token, { kategori: 'makan', bulan: '2026-12', batas: 1_500_000 });
    assert.equal(ganti.status, 200);
    assert.equal(ganti.body.id, baru.body.id);

    const daftar = await api.call('GET', '/api/anggaran?bulan=2026-12', { token: api.budi.token });
    assert.deepEqual(daftar.body, [{ id: baru.body.id, kategori: 'makan', bulan: '2026-12', batas: 1_500_000 }]);
  });

  test('kategori sama di bulan berbeda adalah anggaran terpisah (201 lagi)', async (t) => {
    const api = await setup(t);
    assert.equal((await api.anggaran(api.budi.token, { kategori: 'kos', bulan: '2026-12', batas: 1 })).status, 201);
    assert.equal((await api.anggaran(api.budi.token, { kategori: 'kos', bulan: '2027-01', batas: 1 })).status, 201);
  });

  test('batas 0 dan bulan 13: 400 dengan detail per kolom', async (t) => {
    const api = await setup(t);
    const res = await api.anggaran(api.budi.token, { kategori: 'makan', bulan: '2026-13', batas: 0 });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.details).sort(), ['batas', 'bulan']);
  });
});

describe('GET /api/ringkasan', () => {
  test('menghitung dari data di basis data: tepat 80% -> waspada', async (t) => {
    const api = await setup(t);
    await api.anggaran(api.budi.token, { kategori: 'makan', bulan: '2026-12', batas: 1_000_000 });
    await api.keluar(api.budi.token, makan(500_000, '2026-12-01'));
    await api.keluar(api.budi.token, makan(300_000, '2026-12-15'));
    await api.keluar(api.budi.token, { kategori: 'pendidikan', jumlah: 100_000, tanggal: '2026-12-05' });

    const res = await api.call('GET', '/api/ringkasan?bulan=2026-12', { token: api.budi.token });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.kategori, [
      { kategori: 'makan', batas: 1_000_000, terpakai: 800_000, sisa: 200_000, persen: 80, status: 'waspada' },
      { kategori: 'pendidikan', batas: null, terpakai: 100_000, sisa: null, persen: null, status: 'tanpa-anggaran' },
    ]);
    assert.deepEqual(res.body.total, {
      batas: 1_000_000,
      terpakai: 900_000,
      sisa: 100_000,
      persen: 90,
      status: 'waspada',
    });
    assert.equal(res.body.jumlahTransaksi, 3);
    assert.equal(res.body.rataRataHarian, 29_032);
  });

  test('ringkasan ikut berubah setelah pengeluaran dihapus: lewat -> waspada -> aman', async (t) => {
    const api = await setup(t);
    await api.anggaran(api.budi.token, { kategori: 'hiburan', bulan: '2026-12', batas: 100_000 });
    const besar = await api.keluar(api.budi.token, { kategori: 'hiburan', jumlah: 90_000, tanggal: '2026-12-02' });
    const kecil = await api.keluar(api.budi.token, { kategori: 'hiburan', jumlah: 20_000, tanggal: '2026-12-03' });
    const status = async () =>
      (await api.call('GET', '/api/ringkasan?bulan=2026-12', { token: api.budi.token })).body.kategori[0].status;

    assert.equal(await status(), 'lewat');
    await api.call('DELETE', `/api/pengeluaran/${kecil.body.id}`, { token: api.budi.token });
    assert.equal(await status(), 'waspada');
    await api.call('DELETE', `/api/pengeluaran/${besar.body.id}`, { token: api.budi.token });
    await api.keluar(api.budi.token, { kategori: 'hiburan', jumlah: 79_999, tanggal: '2026-12-04' });
    assert.equal(await status(), 'aman');
  });

  test('bulan tanpa data: 200 dengan total nol, bukan 404 atau NaN', async (t) => {
    const api = await setup(t);
    const res = await api.call('GET', '/api/ringkasan?bulan=2030-01', { token: api.budi.token });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.kategori, []);
    assert.equal(res.body.total.terpakai, 0);
    assert.equal(res.body.rataRataHarian, 0);
  });

  test('?bulan wajib dan harus YYYY-MM: tanpa, kosong, atau salah -> 400', async (t) => {
    const api = await setup(t);
    for (const q of ['', '?bulan=', '?bulan=2026-13', '?bulan=Desember', '?bulan=2026-12&bulan=2027-01']) {
      const res = await api.call('GET', `/api/ringkasan${q}`, { token: api.budi.token });
      assert.equal(res.status, 400, q);
      assert.ok(res.body.details.bulan, q);
    }
  });

  test('hanya menghitung data milik sendiri', async (t) => {
    const api = await setup(t);
    await api.keluar(api.budi.token, makan(500_000, '2026-12-01'));
    await api.keluar(api.cici.token, makan(70_000, '2026-12-01'));
    const cici = await api.call('GET', '/api/ringkasan?bulan=2026-12', { token: api.cici.token });
    assert.equal(cici.body.total.terpakai, 70_000);
    assert.equal(cici.body.jumlahTransaksi, 1);
  });
});

describe('GET /api/admin/users/:id/ringkasan', () => {
  test('admin boleh melihat ringkasan pengguna lain', async (t) => {
    const api = await setup(t);
    await api.anggaran(api.cici.token, { kategori: 'kos', bulan: '2026-12', batas: 1_200_000 });
    await api.keluar(api.cici.token, { kategori: 'kos', jumlah: 1_200_000, tanggal: '2026-12-01' });

    const res = await api.call('GET', `/api/admin/users/${api.cici.id}/ringkasan?bulan=2026-12`, {
      token: api.admin.token,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.username, 'cici');
    assert.equal(res.body.ringkasan.kategori[0].status, 'waspada');
    assert.equal(JSON.stringify(res.body).includes('password'), false);
  });

  test('pengguna biasa 403, termasuk untuk datanya sendiri; tanpa token 401', async (t) => {
    const api = await setup(t);
    const url = (id: number) => `/api/admin/users/${id}/ringkasan?bulan=2026-12`;
    assert.equal((await api.call('GET', url(api.cici.id), { token: api.budi.token })).status, 403);
    assert.equal((await api.call('GET', url(api.budi.id), { token: api.budi.token })).status, 403);
    assert.equal((await api.call('GET', url(api.cici.id))).status, 401);
  });

  test('admin: id tidak ada 404, bulan salah 400', async (t) => {
    const api = await setup(t);
    const panggil = (path: string) => api.call('GET', path, { token: api.admin.token });
    assert.equal((await panggil('/api/admin/users/9999/ringkasan?bulan=2026-12')).status, 404);
    assert.equal((await panggil('/api/admin/users/abc/ringkasan?bulan=2026-12')).status, 404);
    assert.equal((await panggil(`/api/admin/users/${api.cici.id}/ringkasan?bulan=2026-13`)).status, 400);
  });
});

describe('galat umum', () => {
  test('endpoint yang tidak ada: 404 dalam bentuk JSON', async (t) => {
    const api = await setup(t);
    const res = await api.call('GET', '/api/pengeluaran-salah', { token: api.budi.token });
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Endpoint tidak ditemukan.' });
  });

  test('body lebih dari 10 kb: 413, bukan 500', async (t) => {
    const api = await setup(t);
    const res = await api.keluar(api.budi.token, makan(1_000, '2026-12-16', 'x'.repeat(11 * 1024)));
    assert.equal(res.status, 413);
    assert.deepEqual(res.body, { error: 'Body terlalu besar.' });
  });
});
