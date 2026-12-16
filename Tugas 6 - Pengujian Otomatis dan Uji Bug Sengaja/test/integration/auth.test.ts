import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../../src/db/database.ts';
import { ensureAdmin } from '../../src/services/admin.ts';
import type { DatabaseSync } from 'node:sqlite';
import { client, listen } from '../helpers.ts';

let db: DatabaseSync;
let app: Awaited<ReturnType<typeof listen>>;
let call: ReturnType<typeof client>['call'];
let login: ReturnType<typeof client>['login'];

before(async () => {
  db = openDatabase(':memory:');
  await ensureAdmin(db, 'admin', 'sandi-admin-123');
  app = await listen(db);
  ({ call, login } = client(app.base));
});

after(() => app.close());

test('daftar membuat akun berperan pengguna dan menyimpan sandi sebagai hash bcrypt', async () => {
  const res = await call('POST', '/api/auth/register', {
    body: { username: 'budi', password: 'rahasia-budi', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.username, 'budi');
  assert.equal(res.body.role, 'pengguna');
  assert.equal('password_hash' in res.body, false);

  const row = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('budi') as {
    password_hash: string;
  };
  assert.match(row.password_hash, /^\$2[aby]\$12\$/);
  assert.notEqual(row.password_hash, 'rahasia-budi');
});

test('daftar menolak nama yang sudah dipakai dan data tidak valid', async () => {
  const dup = await call('POST', '/api/auth/register', { body: { username: 'BUDI', password: 'sandi-lain-1' } });
  assert.equal(dup.status, 409);
  const bad = await call('POST', '/api/auth/register', { body: { username: 'x', password: 'pendek' } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.details.username);
  assert.ok(bad.body.details.password);
});

test('masuk dengan sandi salah atau akun tidak ada ditolak dengan pesan yang sama', async () => {
  const wrong = await login('budi', 'salah-sandi');
  const missing = await login('tidak-ada', 'salah-sandi');
  assert.equal(wrong.status, 401);
  assert.equal(missing.status, 401);
  assert.equal(wrong.body.error, missing.body.error);
});

test('masuk, /me, keluar, lalu token lama tidak berlaku', async () => {
  const res = await login('budi', 'rahasia-budi');
  assert.equal(res.status, 200);
  const { token } = res.body;
  assert.ok(token);

  const me = await call('GET', '/api/auth/me', { token });
  assert.equal(me.status, 200);
  assert.equal(me.body.username, 'budi');

  assert.equal((await call('POST', '/api/auth/logout', { token })).status, 204);
  assert.equal((await call('GET', '/api/auth/me', { token })).status, 401);
});

test('endpoint admin: 401 tanpa token, 403 untuk pengguna, 200 untuk admin', async () => {
  assert.equal((await call('GET', '/api/admin/users')).status, 401);

  const user = await login('budi', 'rahasia-budi');
  assert.equal((await call('GET', '/api/admin/users', { token: user.body.token })).status, 403);

  const admin = await login('admin', 'sandi-admin-123');
  assert.equal(admin.body.user.role, 'admin');
  const list = await call('GET', '/api/admin/users', { token: admin.body.token });
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.map((u: { username: string }) => u.username).sort(), ['admin', 'budi']);
  assert.ok(list.body.every((u: object) => !('password_hash' in u)));
});

test('token kedaluwarsa ditolak', async () => {
  const { body } = await login('budi', 'rahasia-budi');
  db.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'").run();
  assert.equal((await call('GET', '/api/auth/me', { token: body.token })).status, 401);
});
