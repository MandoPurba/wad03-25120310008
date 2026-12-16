// Seeder data uji: dua akun berperan `pengguna`, masing-masing dengan
// beberapa kegiatan, supaya pemisahan data per pengguna bisa dicoba.
//
//   npm run seed                       sandi acak per akun, dicetak sekali
//   SEED_PASSWORD=... npm run seed     kedua akun memakai sandi itu
//
// Sandi sengaja TIDAK ditulis di kode: sandi yang tertulis di repositori
// diketahui semua orang (lihat K3). Akun admin tidak dibuat di sini; admin
// tetap hanya dari ADMIN_USERNAME/ADMIN_PASSWORD.
import { randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../services/password.ts';
import type { Priority } from '../types.ts';
import { validateCredentials } from '../validators/credentials.ts';
import { openDatabase } from './database.ts';

interface SeedTodo {
  title: string;
  priority: Priority;
  done?: boolean;
}

export const SEED_USERS: readonly { username: string; todos: readonly SeedTodo[] }[] = [
  {
    username: 'budi',
    todos: [
      { title: 'Kerjakan laporan praktikum', priority: 'tinggi' },
      { title: 'Baca materi autentikasi', priority: 'sedang', done: true },
      { title: 'Siapkan presentasi kelompok', priority: 'rendah' },
    ],
  },
  {
    username: 'cici',
    todos: [
      { title: 'Uji endpoint dengan Postman', priority: 'tinggi' },
      { title: 'Rapikan catatan kuliah', priority: 'rendah', done: true },
    ],
  },
];

export interface SeedResult {
  username: string;
  /** Sandi yang dipakai, hanya untuk akun yang baru dibuat. */
  password?: string;
  status: 'dibuat' | 'sudah ada, dilewati';
}

/**
 * Membuat akun uji yang belum ada. Akun yang sudah ada tidak disentuh sama
 * sekali (peran, sandi, dan kegiatannya tetap), supaya seeder tidak pernah
 * bisa dipakai untuk mengubah akun sungguhan.
 */
export async function seed(db: DatabaseSync, sharedPassword?: string): Promise<SeedResult[]> {
  if (sharedPassword !== undefined) {
    const { errors } = validateCredentials({ username: 'cek', password: sharedPassword });
    if (errors.password) throw new Error(`SEED_PASSWORD ditolak: ${errors.password}`);
  }
  const results: SeedResult[] = [];
  for (const { username, todos } of SEED_USERS) {
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
      results.push({ username, status: 'sudah ada, dilewati' });
      continue;
    }
    const password = sharedPassword ?? randomBytes(12).toString('base64url');
    const hash = await hashPassword(password);
    db.exec('BEGIN');
    try {
      const { lastInsertRowid: userId } = db
        .prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'pengguna')")
        .run(username, hash);
      const insertTodo = db.prepare(
        'INSERT INTO todos (user_id, title, priority, done) VALUES (?, ?, ?, ?)',
      );
      for (const todo of todos) insertTodo.run(userId, todo.title, todo.priority, todo.done ? 1 : 0);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    results.push({ username, password, status: 'dibuat' });
  }
  return results;
}

if (import.meta.main) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Seeder data uji tidak boleh dijalankan saat NODE_ENV=production.');
    process.exit(1);
  }
  const db = openDatabase(process.env.DB_PATH || 'data/kegiatan.db');
  try {
    const results = await seed(db, process.env.SEED_PASSWORD || undefined);
    for (const r of results) {
      console.log(`${r.username.padEnd(6)} ${r.status}${r.password ? `  sandi: ${r.password}` : ''}`);
    }
    if (results.some((r) => r.password) && !process.env.SEED_PASSWORD) {
      console.log('\nSandi acak di atas hanya ditampilkan sekali. Simpan untuk pengujian.');
    }
  } catch (err) {
    console.error((err as Error).message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
