// Menjalankan bukti/tugas5.postman_collection.json terhadap server sungguhan,
// tanpa Postman/Newman. Server dinyalakan dengan basis data sementara dan
// sandi admin acak (tidak disimpan di mana pun), lalu setiap request dikirim
// berurutan dan tes status di koleksi diperiksa.
//
//   node bukti/jalankan-koleksi.mjs
//
// Keluaran: bukti/hasil-koleksi.txt dan bukti/hasil-koleksi.json.
// Token di keluaran dipotong supaya tidak tersimpan utuh.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const collection = JSON.parse(readFileSync(join(here, 'tugas5.postman_collection.json'), 'utf8'));

const port = await new Promise((resolve) => {
  const srv = createServer().listen(0, () => {
    const { port: p } = srv.address();
    srv.close(() => resolve(p));
  });
});
const dir = mkdtempSync(join(tmpdir(), 'tugas5-koleksi-'));
const adminPassword = randomBytes(18).toString('base64url');

const server = spawn(process.execPath, ['src/server.js'], {
  cwd: root,
  env: {
    PATH: process.env.PATH,
    PORT: String(port),
    DB_PATH: join(dir, 'koleksi.db'),
    ADMIN_USERNAME: 'admin',
    ADMIN_PASSWORD: adminPassword,
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('API berjalan') && resolve());
  server.on('exit', (code) => reject(new Error(`server berhenti (kode ${code})`)));
});

const vars = Object.fromEntries(collection.variable.map((v) => [v.key, v.value]));
vars.baseUrl = `http://127.0.0.1:${port}`;
vars.adminPassword = adminPassword;
const fill = (text) => text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
const mask = (value) =>
  JSON.stringify(value, (k, v) => (k === 'token' && typeof v === 'string' ? `${v.slice(0, 8)}…` : v), 2);
const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

const results = [];
for (const folder of collection.item) {
  for (const item of folder.item) {
    const { request } = item;
    const exec = item.event[0].script.exec.join('\n');
    const headers = Object.fromEntries(request.header.map((h) => [h.key, h.value]));
    if (request.auth?.type === 'bearer') {
      headers.Authorization = `Bearer ${fill(request.auth.bearer[0].value)}`;
    }
    const res = await fetch(fill(request.url.raw), {
      method: request.method,
      headers,
      body: request.body ? fill(request.body.raw) : undefined,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;

    const checks = [];
    const expected = Number(/have\.status\((\d+)\)/.exec(exec)[1]);
    checks.push({ name: `status ${expected}`, ok: res.status === expected });
    for (const [, field, value] of exec.matchAll(/json\(\)\.([\w.]+)\)\.to\.eql\('([^']*)'\)/g)) {
      checks.push({ name: `${field} = ${value}`, ok: get(json, field) === value });
    }
    for (const [, key, field] of exec.matchAll(/collectionVariables\.set\('(\w+)', pm\.response\.json\(\)\.(\w+)\)/g)) {
      vars[key] = String(get(json, field));
    }
    const retryAfter = res.headers.get('retry-after');
    const authenticate = res.headers.get('www-authenticate');
    results.push({
      folder: folder.name,
      name: item.name,
      method: request.method,
      path: request.url.raw.replace('{{baseUrl}}', ''),
      auth: request.auth?.type === 'bearer' ? request.auth.bearer[0].value : null,
      requestBody: request.body?.raw ?? null,
      status: res.status,
      headers: {
        ...(retryAfter ? { 'Retry-After': retryAfter } : {}),
        ...(authenticate ? { 'WWW-Authenticate': authenticate } : {}),
      },
      response: json === null ? null : JSON.parse(mask(json)),
      checks,
      ok: checks.every((c) => c.ok),
    });
  }
}

server.kill();
rmSync(dir, { recursive: true, force: true });

const lines = [];
let lastFolder;
for (const r of results) {
  if (r.folder !== lastFolder) lines.push('', `== ${(lastFolder = r.folder)}`);
  lines.push(`${r.ok ? '✔' : '✖'} ${r.status} ${r.method} ${r.path}  — ${r.name}`);
  if (r.response !== null) lines.push(`    ${JSON.stringify(r.response)}`);
}
const passed = results.filter((r) => r.ok).length;
lines.push('', `${passed}/${results.length} request sesuai harapan`);
writeFileSync(join(here, 'hasil-koleksi.txt'), `${lines.join('\n').trim()}\n`);
writeFileSync(join(here, 'hasil-koleksi.json'), `${JSON.stringify(results, null, 2)}\n`);
console.log(lines.join('\n'));
process.exitCode = passed === results.length ? 0 : 1;
