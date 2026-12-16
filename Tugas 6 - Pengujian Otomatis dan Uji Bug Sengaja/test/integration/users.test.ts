import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { ensureAdmin } from '../../src/services/admin.ts';
import { startApp } from '../helpers.ts';

/** Admin, budi (2 kegiatan, 1 selesai), dan cici (1 kegiatan). */
async function setup(t: TestContext) {
  const api = await startApp(t, (db) => ensureAdmin(db, 'admin', 'sandi-admin-123'));
  await api.register('budi', 'rahasia-budi');
  await api.register('cici', 'rahasia-cici');
  const session = async (username: string, password: string) => {
    const { body } = await api.login(username, password);
    return { token: body.token as string, id: body.user.id as number };
  };
  const admin = await session('admin', 'sandi-admin-123');
  const budi = await session('budi', 'rahasia-budi');
  const cici = await session('cici', 'rahasia-cici');

  const add = (token: string, body: object) => api.call('POST', '/api/todos', { token, body });
  const first = await add(budi.token, { title: 'Tugas Budi 1' });
  await add(budi.token, { title: 'Tugas Budi 2' });
  await api.call('PATCH', `/api/todos/${first.body.id}`, { token: budi.token, body: { done: true } });
  await add(cici.token, { title: 'Tugas Cici' });
  return { ...api, admin, budi, cici };
}

const titles = (body: { todos: { title: string }[] }) => body.todos.map((t) => t.title);

test('/api/users/me tanpa token: 401', async (t) => {
  const api = await setup(t);
  const res = await api.call('GET', '/api/users/me');
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('www-authenticate'), 'Bearer');
});

test('/api/users/me menampilkan data masing-masing pengguna saja', async (t) => {
  const api = await setup(t);

  const budi = await api.call('GET', '/api/users/me', { token: api.budi.token });
  assert.equal(budi.status, 200);
  assert.equal(budi.body.user.username, 'budi');
  assert.deepEqual(titles(budi.body), ['Tugas Budi 1', 'Tugas Budi 2']);
  assert.deepEqual(budi.body.summary, { total: 2, done: 1, active: 1 });

  const cici = await api.call('GET', '/api/users/me', { token: api.cici.token });
  assert.equal(cici.body.user.username, 'cici');
  assert.deepEqual(titles(cici.body), ['Tugas Cici']);
  assert.deepEqual(cici.body.summary, { total: 1, done: 0, active: 1 });

  for (const body of [budi.body, cici.body]) {
    assert.equal(JSON.stringify(body).includes('password'), false);
  }
});

test('/api/users/:id: pemilik sendiri 200, sama dengan /me', async (t) => {
  const api = await setup(t);
  const byId = await api.call('GET', `/api/users/${api.budi.id}`, { token: api.budi.token });
  const me = await api.call('GET', '/api/users/me', { token: api.budi.token });
  assert.equal(byId.status, 200);
  assert.deepEqual(byId.body, me.body);
});

test('/api/users/:id: pengguna lain 403, termasuk id yang tidak ada', async (t) => {
  const api = await setup(t);
  const other = await api.call('GET', `/api/users/${api.cici.id}`, { token: api.budi.token });
  const missing = await api.call('GET', '/api/users/9999', { token: api.budi.token });
  const garbage = await api.call('GET', '/api/users/abc', { token: api.budi.token });
  assert.equal(other.status, 403);
  assert.equal(missing.status, 403);
  assert.equal(garbage.status, 403);
  // Jawaban identik: 403 tidak membocorkan apakah id itu terdaftar.
  assert.deepEqual(other.body, missing.body);
});

test('/api/users/:id: admin boleh melihat siapa pun, id tidak ada 404', async (t) => {
  const api = await setup(t);
  const cici = await api.call('GET', `/api/users/${api.cici.id}`, { token: api.admin.token });
  assert.equal(cici.status, 200);
  assert.deepEqual(titles(cici.body), ['Tugas Cici']);
  assert.equal((await api.call('GET', '/api/users/9999', { token: api.admin.token })).status, 404);
});

test('peran pengguna tidak bisa membuka endpoint admin: 403', async (t) => {
  const api = await setup(t);
  assert.equal((await api.call('GET', '/api/admin/users', { token: api.budi.token })).status, 403);
  assert.equal((await api.call('GET', '/api/admin/users', { token: api.admin.token })).status, 200);
});
