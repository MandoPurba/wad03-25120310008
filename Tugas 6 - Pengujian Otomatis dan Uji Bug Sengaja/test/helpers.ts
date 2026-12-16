import type { TestContext } from 'node:test';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type AddressInfo } from 'node:net';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../src/db/database.ts';
import { createApp } from '../src/app.ts';

export interface CallResult {
  status: number;
  headers: Headers;
  // Isi respons JSON. Bentuknya berbeda-beda per endpoint, jadi diperiksa
  // dengan assert di masing-masing uji.
  body: any;
}

export interface CallOptions {
  body?: unknown;
  token?: string;
}

export function client(base: string) {
  async function call(method: string, path: string, { body, token }: CallOptions = {}): Promise<CallResult> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
  }
  const register = (username: string, password: string) =>
    call('POST', '/api/auth/register', { body: { username, password } });
  const login = (username: string, password: string) =>
    call('POST', '/api/auth/login', { body: { username, password } });
  return { call, register, login };
}

/** Kunci JWT acak untuk uji; tidak ada kunci yang tertulis di kode. */
export const randomSecret = () => randomBytes(32).toString('base64url');

/**
 * Menyalakan aplikasi pada port acak di 127.0.0.1. Alamatnya harus sama
 * dengan yang dipanggil klien: dengan listen(0) saja server mendengarkan di
 * semua alamat, dan port yang sama bisa sedang dipegang aplikasi lain khusus
 * di 127.0.0.1, sehingga permintaan uji nyasar ke aplikasi itu (uji flaky).
 */
export async function listen(db: DatabaseSync, jwtSecret = randomSecret()) {
  const server = createApp(db, { jwtSecret }).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  return {
    base: `http://127.0.0.1:${port}`,
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}

/**
 * Aplikasi baru dengan SQLite di memori untuk satu uji. Ditutup lewat t.after
 * supaya server tetap ditutup walau assertion gagal (kalau tidak, proses uji
 * menggantung).
 */
export async function startApp(t: TestContext, setup?: (db: DatabaseSync) => unknown) {
  const db = openDatabase(':memory:');
  if (setup) await setup(db);
  const app = await listen(db);
  t.after(app.close);
  return { db, base: app.base, ...client(app.base) };
}

/** Meminta port kosong ke OS. PORT=0 tidak bisa dipakai karena server membacanya sebagai 3000. */
export function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const srv = createServer().listen(0, () => {
      const { port } = srv.address() as AddressInfo;
      srv.close(() => resolve(port));
    });
  });
}

export type RunResult = { code: number | 'listening' | 'timeout' | null; output: string };

/** Menjalankan `node src/server.ts` dengan env tertentu; selesai saat proses keluar atau sudah mendengarkan. */
export async function runServer(env: Record<string, string>): Promise<RunResult> {
  const dir = mkdtempSync(join(tmpdir(), 'tugas6-'));
  const port = String(await freePort());
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['src/server.ts'], {
      env: {
        PATH: process.env.PATH ?? '',
        PORT: port,
        DB_PATH: join(dir, 'uji.db'),
        JWT_SECRET: randomSecret(),
        ...env,
      },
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
