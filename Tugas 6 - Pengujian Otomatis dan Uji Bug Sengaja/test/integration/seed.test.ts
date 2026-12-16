import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ensureAdmin } from '../../src/services/admin.ts';
import { SEED_USERS, seed } from '../../src/db/seed.ts';
import { startApp } from '../helpers.ts';

test('seeder membuat 2 akun pengguna beserta anggaran dan pengeluarannya, dan sandinya bisa dipakai masuk', async (t) => {
  const api = await startApp(t);
  const results = await seed(api.db, undefined, '2026-12');
  assert.deepEqual(
    results.map((r) => [r.username, r.status]),
    [
      ['budi', 'dibuat'],
      ['cici', 'dibuat'],
    ],
  );

  for (const [i, r] of results.entries()) {
    const login = await api.login(r.username, r.password!);
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'pengguna');
    const list = await api.call('GET', '/api/pengeluaran?bulan=2026-12', { token: login.body.token });
    assert.deepEqual(
      list.body.map((p: { catatan: string }) => p.catatan),
      // API mengurutkan menurut tanggal.
      SEED_USERS[i]!.pengeluaran.toSorted((a, b) => a.hari - b.hari).map((p) => p.catatan),
    );
    const anggaran = await api.call('GET', '/api/anggaran?bulan=2026-12', { token: login.body.token });
    assert.equal(anggaran.body.length, SEED_USERS[i]!.anggaran.length);
  }
  // Sandi acak, berbeda per akun, dan tersimpan sebagai hash bcrypt.
  assert.notEqual(results[0]!.password, results[1]!.password);
  const hashes = api.db.prepare('SELECT password_hash FROM users').all() as { password_hash: string }[];
  assert.ok(hashes.every((h) => /^\$2[aby]\$12\$/.test(h.password_hash)));
});

test('seeder bisa dijalankan ulang tanpa menggandakan atau mengubah akun', async (t) => {
  const api = await startApp(t);
  const [budi] = await seed(api.db, 'sandi-uji-bersama');
  const again = await seed(api.db, 'sandi-lain-sekali');
  assert.deepEqual(again.map((r) => r.status), ['sudah ada, dilewati', 'sudah ada, dilewati']);
  assert.equal(again.some((r) => r.password), false);

  const count = api.db.prepare('SELECT COUNT(*) AS n FROM pengeluaran').get() as { n: number };
  assert.equal(count.n, SEED_USERS.reduce((n, u) => n + u.pengeluaran.length, 0));
  assert.equal((await api.login('budi', budi!.password!)).status, 200);
  assert.equal((await api.login('budi', 'sandi-lain-sekali')).status, 401);
});

test('seeder tidak menyentuh akun yang sudah ada, termasuk perannya', async (t) => {
  const api = await startApp(t);
  // Nama "budi" sudah dipakai admin sungguhan: seeder tidak boleh menurunkan
  // perannya atau mengganti sandinya.
  await ensureAdmin(api.db, 'budi', 'sandi-admin-budi');
  const results = await seed(api.db);
  assert.equal(results[0]!.status, 'sudah ada, dilewati');
  const login = await api.login('budi', 'sandi-admin-budi');
  assert.equal(login.body.user.role, 'admin');
});

test('SEED_PASSWORD yang terlalu pendek ditolak', async (t) => {
  const api = await startApp(t);
  await assert.rejects(seed(api.db, 'pendek'), /SEED_PASSWORD ditolak/);
  const count = api.db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  assert.equal(count.n, 0);
});

test('npm run seed: menolak NODE_ENV=production, dan tidak ada sandi di kode', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tugas6-seed-'));
  try {
    const run = (env: Record<string, string>) =>
      spawnSync(process.execPath, ['src/db/seed.ts'], {
        env: { PATH: process.env.PATH ?? '', DB_PATH: join(dir, 'seed.db'), ...env },
        encoding: 'utf8',
      });
    const prod = run({ NODE_ENV: 'production' });
    assert.equal(prod.status, 1);
    assert.match(prod.stderr, /tidak boleh dijalankan saat NODE_ENV=production/);

    const dev = run({});
    assert.equal(dev.status, 0, dev.stderr);
    assert.match(dev.stdout, /budi\s+dibuat\s+sandi: \S{16}/);
    assert.match(dev.stdout, /cici\s+dibuat\s+sandi: \S{16}/);
    assert.match(run({}).stdout, /budi\s+sudah ada, dilewati/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.doesNotMatch(readFileSync('src/db/seed.ts', 'utf8'), /password:\s*'/);
});
