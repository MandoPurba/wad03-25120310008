// Uji regresi untuk setiap kelemahan yang ditemukan saat mengaudit versi awal
// dari AI (commit b82e641). Setiap uji menyatakan perilaku yang BENAR, jadi
// pada versi awal uji-uji ini gagal, dan setelah perbaikan semuanya lulus.
import { test as baseTest, describe, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/db.ts';
import { ensureAdmin, verifyPassword } from '../src/auth.ts';
import type { UserRow } from '../src/types.ts';
import { freePort, startApp } from './helpers.ts';

const test = (name: string, fn: (t: TestContext) => Promise<void>) =>
  baseTest(name, { timeout: 30_000 }, fn);

type RunResult = { code: number | 'listening' | 'timeout' | null; output: string };

/** Menjalankan `node src/server.ts` dengan env tertentu; selesai saat proses keluar atau sudah mendengarkan. */
async function runServer(env: Record<string, string>): Promise<RunResult> {
  const dir = mkdtempSync(join(tmpdir(), 'tugas5-'));
  const port = String(await freePort());
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['src/server.ts'], {
      env: { PATH: process.env.PATH, PORT: port, DB_PATH: join(dir, 'uji.db'), ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const finish = (code: RunResult['code']) => {
      clearTimeout(timer);
      child.kill();
      rmSync(dir, { recursive: true, force: true });
      resolve({ code, output });
    };
    const onData = (chunk: Buffer) => {
      output += chunk;
      if (output.includes('API berjalan')) finish('listening');
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code) => finish(code));
    const timer = setTimeout(() => finish('timeout'), 10_000);
  });
}

describe('K1 — akun yang sudah terdaftar tidak boleh dinaikkan menjadi admin', () => {
  test('ensureAdmin menolak nama yang sudah dipakai akun biasa', async (t) => {
    const app = await startApp(t);
    await app.register('admin', 'sandi-penyerang');
    await assert.rejects(ensureAdmin(app.db, 'admin', 'sandi-admin-asli'));

    const attacker = await app.login('admin', 'sandi-penyerang');
    assert.equal(attacker.body?.user?.role ?? 'pengguna', 'pengguna');
  });
});

describe('K2 — ADMIN_PASSWORD yang diganti harus berlaku', () => {
  test('sandi lama tidak berlaku lagi dan sesi lama dicabut', async (t) => {
    const app = await startApp(t, (db) => ensureAdmin(db, 'admin', 'sandi-lama-bocor'));
    const old = await app.login('admin', 'sandi-lama-bocor');
    assert.equal(old.status, 200);

    await ensureAdmin(app.db, 'admin', 'sandi-baru-rotasi');
    const { password_hash: hash } = app.db
      .prepare("SELECT password_hash FROM users WHERE username = 'admin'")
      .get() as Pick<UserRow, 'password_hash'>;
    assert.equal(await verifyPassword('sandi-lama-bocor', hash), false);
    assert.equal(await verifyPassword('sandi-baru-rotasi', hash), true);
    assert.equal((await app.call('GET', '/api/auth/me', { token: old.body.token })).status, 401);
  });
});

describe('K3 — server menolak sandi admin contoh dari .env.example', () => {
  test('ADMIN_PASSWORD contoh membuat server berhenti', async (t) => {
    const { code, output } = await runServer({
      ADMIN_USERNAME: 'admin',
      ADMIN_PASSWORD: 'ganti-dengan-sandi-kuat',
    });
    assert.equal(code, 1, output);
  });

  test('sandi admin yang wajar tetap diterima', async (t) => {
    const { code, output } = await runServer({
      ADMIN_USERNAME: 'admin',
      ADMIN_PASSWORD: 'Kuda-Baterai-Staples-91',
    });
    assert.equal(code, 'listening', output);
  });
});

describe('K4 — /api/todos wajib masuk dan hanya milik sendiri', () => {
  test('tanpa token: 401 untuk semua operasi', async (t) => {
    const app = await startApp(t);
    assert.equal((await app.call('GET', '/api/todos')).status, 401);
    assert.equal((await app.call('POST', '/api/todos', { body: { title: 'anonim' } })).status, 401);
    assert.equal((await app.call('PATCH', '/api/todos/1', { body: { done: true } })).status, 401);
    assert.equal((await app.call('DELETE', '/api/todos/1')).status, 401);
  });

  test('pengguna lain tidak bisa melihat, mengubah, atau menghapus', async (t) => {
    const app = await startApp(t);
    await app.register('budi', 'rahasia-budi');
    await app.register('cici', 'rahasia-cici');
    const budi = (await app.login('budi', 'rahasia-budi')).body.token;
    const cici = (await app.login('cici', 'rahasia-cici')).body.token;

    const created = await app.call('POST', '/api/todos', { token: budi, body: { title: 'Milik Budi' } });
    assert.equal(created.status, 201);
    const id = created.body.id;

    assert.deepEqual((await app.call('GET', '/api/todos', { token: cici })).body, []);
    assert.equal((await app.call('GET', `/api/todos/${id}`, { token: cici })).status, 404);
    assert.equal((await app.call('PATCH', `/api/todos/${id}`, { token: cici, body: { done: true } })).status, 404);
    assert.equal((await app.call('DELETE', `/api/todos/${id}`, { token: cici })).status, 404);

    const mine = await app.call('GET', `/api/todos/${id}`, { token: budi });
    assert.equal(mine.status, 200);
    assert.equal(mine.body.done, false);
  });
});

describe('K5 — percobaan masuk dibatasi', () => {
  test('setelah 5 sandi salah: 429 + Retry-After, sandi benar pun ditahan', async (t) => {
    const app = await startApp(t);
    await app.register('budi', 'rahasia-budi');
    for (let i = 0; i < 5; i++) {
      assert.equal((await app.login('budi', `tebakan-${i}`)).status, 401);
    }
    const blocked = await app.login('budi', 'tebakan-5');
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
    assert.equal((await app.login('budi', 'rahasia-budi')).status, 429);
  });

  test('akun lain dari alamat yang sama tidak ikut terkunci', async (t) => {
    const app = await startApp(t);
    await app.register('budi', 'rahasia-budi');
    await app.register('cici', 'rahasia-cici');
    for (let i = 0; i < 6; i++) await app.login('budi', `tebakan-${i}`);
    assert.equal((await app.login('cici', 'rahasia-cici')).status, 200);
  });
});

describe('K6 — pendaftaran dibatasi supaya nama pengguna tidak bisa diurutkan massal', () => {
  test('lebih dari 10 percobaan daftar per jam dari satu alamat: 429', async (t) => {
    const app = await startApp(t);
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await app.register(`calon${i}`, 'x')).status);
    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(400));
    assert.equal(statuses[10], 429);
  });
});

describe('K7 — sandi lebih dari 72 byte tidak boleh dipotong saat masuk', () => {
  test('sandi benar + tambahan di belakangnya ditolak', async (t) => {
    const app = await startApp(t);
    const p72 = 'a'.repeat(72);
    assert.equal((await app.register('dodi', p72)).status, 201);
    assert.equal((await app.login('dodi', `${p72}tambahan`)).status, 401);
    assert.equal((await app.login('dodi', p72)).status, 200);
  });
});
