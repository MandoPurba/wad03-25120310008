// Seeder data uji: dua akun berperan `pengguna`, masing-masing dengan
// anggaran dan pengeluaran bulan berjalan. Angkanya dipilih supaya ringkasan
// memperlihatkan semua status: aman, waspada, lewat, dan tanpa-anggaran.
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
import type { Kategori } from '../types.ts';
import { validateCredentials } from '../validators/credentials.ts';
import { openDatabase } from './database.ts';

interface SeedUser {
  username: string;
  anggaran: readonly { kategori: Kategori; batas: number }[];
  /** `hari` = tanggal di bulan yang di-seed. */
  pengeluaran: readonly { kategori: Kategori; jumlah: number; hari: number; catatan: string }[];
}

export const SEED_USERS: readonly SeedUser[] = [
  {
    username: 'budi',
    anggaran: [
      { kategori: 'makan', batas: 1_500_000 }, //         1.250.000 = 83%  -> waspada
      { kategori: 'transportasi', batas: 400_000 }, //      150.000 = 38%  -> aman
      { kategori: 'hiburan', batas: 200_000 }, //           250.000 = 125% -> lewat
    ],
    pengeluaran: [
      { kategori: 'makan', jumlah: 450_000, hari: 1, catatan: 'Belanja bulanan' },
      { kategori: 'makan', jumlah: 500_000, hari: 8, catatan: 'Makan siang seminggu' },
      { kategori: 'makan', jumlah: 300_000, hari: 15, catatan: 'Makan malam' },
      { kategori: 'transportasi', jumlah: 150_000, hari: 3, catatan: 'Isi saldo e-money' },
      { kategori: 'hiburan', jumlah: 250_000, hari: 10, catatan: 'Konser' },
    ],
  },
  {
    username: 'cici',
    anggaran: [{ kategori: 'kos', batas: 1_200_000 }], //  1.200.000 = 100% -> waspada (belum lewat)
    pengeluaran: [
      { kategori: 'kos', jumlah: 1_200_000, hari: 1, catatan: 'Bayar kos' },
      { kategori: 'pendidikan', jumlah: 300_000, hari: 5, catatan: 'Buku kuliah' }, // tanpa anggaran
    ],
  },
];

/** Bulan berjalan menurut jam lokal, YYYY-MM. */
export function bulanIni(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export interface SeedResult {
  username: string;
  /** Sandi yang dipakai, hanya untuk akun yang baru dibuat. */
  password?: string;
  status: 'dibuat' | 'sudah ada, dilewati';
}

/**
 * Membuat akun uji yang belum ada, dengan data untuk `bulan` (YYYY-MM).
 * Akun yang sudah ada tidak disentuh sama sekali (peran, sandi, dan datanya
 * tetap), supaya seeder tidak pernah bisa dipakai untuk mengubah akun sungguhan.
 */
export async function seed(
  db: DatabaseSync,
  sharedPassword?: string,
  bulan = bulanIni(),
): Promise<SeedResult[]> {
  if (sharedPassword !== undefined) {
    const { errors } = validateCredentials({ username: 'cek', password: sharedPassword });
    if (errors.password) throw new Error(`SEED_PASSWORD ditolak: ${errors.password}`);
  }
  const results: SeedResult[] = [];
  for (const { username, anggaran, pengeluaran } of SEED_USERS) {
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
      const insertAnggaran = db.prepare(
        'INSERT INTO anggaran (user_id, kategori, bulan, batas) VALUES (?, ?, ?, ?)',
      );
      for (const a of anggaran) insertAnggaran.run(userId, a.kategori, bulan, a.batas);
      const insertPengeluaran = db.prepare(
        'INSERT INTO pengeluaran (user_id, kategori, jumlah, tanggal, catatan) VALUES (?, ?, ?, ?, ?)',
      );
      for (const p of pengeluaran) {
        const tanggal = `${bulan}-${String(p.hari).padStart(2, '0')}`;
        insertPengeluaran.run(userId, p.kategori, p.jumlah, tanggal, p.catatan);
      }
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
  const db = openDatabase(process.env.DB_PATH || 'data/anggaran.db');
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
