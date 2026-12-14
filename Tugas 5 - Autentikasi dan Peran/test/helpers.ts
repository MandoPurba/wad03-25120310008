import type { TestContext } from 'node:test';
import { createServer, type AddressInfo } from 'node:net';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../src/db.ts';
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

/** Menyalakan aplikasi pada port acak. */
export async function listen(db: DatabaseSync) {
  const server = createApp(db).listen(0);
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
  return { db, ...client(app.base) };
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
