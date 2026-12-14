import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';
import { ensureAdmin } from '../src/auth.js';

let server;
let base;
let db;

before(async () => {
  db = openDatabase(':memory:');
  await ensureAdmin(db, 'admin', 'sandi-admin-123');
  server = createApp(db).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

async function call(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const login = (username, password) => call('POST', '/api/auth/login', { body: { username, password } });

test('daftar membuat akun berperan pengguna dan menyimpan sandi sebagai hash bcrypt', async () => {
  const res = await call('POST', '/api/auth/register', {
    body: { username: 'budi', password: 'rahasia-budi', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.username, 'budi');
  assert.equal(res.body.role, 'pengguna');
  assert.equal('password_hash' in res.body, false);

  const row = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('budi');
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
  assert.deepEqual(list.body.map((u) => u.username).sort(), ['admin', 'budi']);
  assert.ok(list.body.every((u) => !('password_hash' in u)));
});

test('token kedaluwarsa ditolak', async () => {
  const { body } = await login('budi', 'rahasia-budi');
  db.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'").run();
  assert.equal((await call('GET', '/api/auth/me', { token: body.token })).status, 401);
});
