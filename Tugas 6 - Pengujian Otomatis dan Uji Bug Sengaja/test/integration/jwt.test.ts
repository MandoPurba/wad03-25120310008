import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT, UnsecuredJWT, decodeJwt, decodeProtectedHeader } from 'jose';
import { openDatabase } from '../../src/db/database.ts';
import { ensureAdmin } from '../../src/services/admin.ts';
import { TOKEN_TTL_SECONDS, createTokenService } from '../../src/services/token.ts';
import { client, listen, randomSecret, runServer } from '../helpers.ts';

/** Aplikasi dengan kunci yang diketahui uji, supaya uji bisa memalsukan token. */
async function setup(t: TestContext) {
  const secret = randomSecret();
  const db = openDatabase(':memory:');
  await ensureAdmin(db, 'admin', 'sandi-admin-123');
  const app = await listen(db, secret);
  t.after(app.close);
  const api = client(app.base);
  await api.register('budi', 'rahasia-budi');
  const login = await api.login('budi', 'rahasia-budi');
  return { db, secret, ...api, token: login.body.token as string, userId: login.body.user.id as number };
}

const me = (api: Awaited<ReturnType<typeof setup>>, token: string) =>
  api.call('GET', '/api/auth/me', { token });

test('masuk menghasilkan JWT HS256 dengan sub, jti, iss, aud, dan exp 1 jam', async (t) => {
  const api = await setup(t);
  assert.equal(api.token.split('.').length, 3);
  assert.deepEqual(decodeProtectedHeader(api.token), { alg: 'HS256', typ: 'JWT' });

  const claims = decodeJwt(api.token);
  assert.equal(claims.sub, String(api.userId));
  assert.equal(claims.iss, 'tugas6-api');
  assert.equal(claims.aud, 'tugas6-api');
  assert.match(String(claims.jti), /^[0-9a-f-]{36}$/);
  assert.equal(claims.exp! - claims.iat!, TOKEN_TTL_SECONDS);
  // Isi JWT hanya di-encode base64, bukan dienkripsi: tidak boleh ada rahasia.
  assert.equal(JSON.stringify(claims).includes('$2'), false);
  assert.equal((await me(api, api.token)).status, 200);
});

test('token "alg": "none" ditolak', async (t) => {
  const api = await setup(t);
  const { jti } = decodeJwt(api.token);
  const forged = new UnsecuredJWT({ role: 'admin' })
    .setSubject(String(api.userId))
    .setJti(jti!)
    .setIssuer('tugas6-api')
    .setAudience('tugas6-api')
    .setIssuedAt()
    .setExpirationTime('1h')
    .encode();
  assert.equal((await me(api, forged)).status, 401);
});

test('token yang ditandatangani dengan kunci lain ditolak', async (t) => {
  const api = await setup(t);
  const other = createTokenService(randomSecret());
  const { token } = await other.sign({ id: api.userId, role: 'pengguna' });
  assert.equal((await me(api, token)).status, 401);
});

test('isi token diubah (role: admin) -> tanda tangan tidak cocok -> 401', async (t) => {
  const api = await setup(t);
  const [header, payload, signature] = api.token.split('.');
  const claims = JSON.parse(Buffer.from(payload!, 'base64url').toString());
  claims.role = 'admin';
  claims.sub = '1';
  const tampered = [header, Buffer.from(JSON.stringify(claims)).toString('base64url'), signature].join('.');
  assert.equal((await me(api, tampered)).status, 401);
  assert.equal((await api.call('GET', '/api/admin/users', { token: tampered })).status, 401);
});

test('JWT kedaluwarsa ditolak walaupun tanda tangannya sah', async (t) => {
  const api = await setup(t);
  const { jti } = decodeJwt(api.token);
  const past = Math.floor(Date.now() / 1000) - 10;
  const expired = await new SignJWT({ role: 'pengguna' })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(api.userId))
    .setJti(jti!)
    .setIssuer('tugas6-api')
    .setAudience('tugas6-api')
    .setIssuedAt(past - 3600)
    .setExpirationTime(past)
    .sign(new TextEncoder().encode(api.secret));
  assert.equal((await me(api, expired)).status, 401);
});

test('JWT sah tetapi jti tidak tercatat (tidak lewat /login) ditolak', async (t) => {
  const api = await setup(t);
  const { token } = await createTokenService(api.secret).sign({ id: api.userId, role: 'pengguna' });
  assert.equal((await me(api, token)).status, 401);
});

test('keluar mencabut JWT walaupun belum kedaluwarsa', async (t) => {
  const api = await setup(t);
  assert.equal((await api.call('POST', '/api/auth/logout', { token: api.token })).status, 204);
  assert.equal((await me(api, api.token)).status, 401);
});

test('peran dibaca dari basis data, bukan dari klaim role di token', async (t) => {
  const api = await setup(t);
  assert.equal(decodeJwt(api.token).role, 'pengguna');
  assert.equal((await api.call('GET', '/api/admin/users', { token: api.token })).status, 403);

  api.db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(api.userId);
  assert.equal((await api.call('GET', '/api/admin/users', { token: api.token })).status, 200);

  api.db.prepare("UPDATE users SET role = 'pengguna' WHERE id = ?").run(api.userId);
  assert.equal((await api.call('GET', '/api/admin/users', { token: api.token })).status, 403);
});

test('server menolak menyala tanpa JWT_SECRET, dengan kunci pendek, atau nilai contoh', async () => {
  for (const [secret, message] of [
    ['', 'JWT_SECRET wajib diisi.'],
    ['pendek-sekali', 'JWT_SECRET minimal 32 karakter.'],
    ['secret', 'JWT_SECRET masih memakai nilai contoh.'],
  ] as const) {
    const { code, output } = await runServer({ JWT_SECRET: secret });
    assert.equal(code, 1, output);
    assert.match(output, new RegExp(message.replace('.', '\\.')));
  }
});
