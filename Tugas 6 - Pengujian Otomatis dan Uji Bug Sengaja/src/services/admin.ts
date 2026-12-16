// Akun admin dibuat dari variabel lingkungan saat server dinyalakan, bukan
// lewat endpoint daftar. Lihat K1, K2, dan K3 di README.
import type { DatabaseSync } from 'node:sqlite';
import type { UserRow } from '../types.ts';
import { hashPassword, verifyPassword } from './password.ts';
import { revokeAllSessions } from './session.ts';

// Sandi contoh yang pernah tertulis di .env.example. Siapa pun yang membaca
// repositori tahu nilainya, jadi tidak boleh dipakai sebagai sandi admin.
const KNOWN_PLACEHOLDERS = new Set(['ganti-dengan-sandi-kuat']);
export const ADMIN_PASSWORD_MIN = 12;

/**
 * Syarat tambahan untuk sandi admin dari variabel lingkungan.
 * Mengembalikan alasan penolakan, atau null bila sandi diterima.
 */
export function adminPasswordProblem(password: string): string | null {
  if (KNOWN_PLACEHOLDERS.has(password)) {
    return 'masih memakai nilai contoh dari .env.example.';
  }
  if (password.length < ADMIN_PASSWORD_MIN) {
    return `sandi admin minimal ${ADMIN_PASSWORD_MIN} karakter.`;
  }
  return null;
}

/**
 * Memastikan akun admin ada. Akun admin tidak bisa dibuat lewat endpoint
 * daftar, jadi ini satu-satunya jalurnya.
 *
 * Nama yang sudah dipakai akun biasa TIDAK dinaikkan menjadi admin: akun itu
 * bisa saja didaftarkan orang lain lewat /register sebelum server diberi
 * ADMIN_USERNAME, dan menaikkannya berarti menyerahkan peran admin kepada
 * pemilik sandi akun itu (K1). Server menolak menyala dan operator harus
 * memilih nama lain atau menangani akun itu secara manual.
 */
export async function ensureAdmin(db: DatabaseSync, username: string, password: string): Promise<void> {
  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
    | UserRow
    | undefined;
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(
        `Nama "${username}" sudah dipakai akun berperan "${existing.role}". ` +
          'Akun itu tidak dinaikkan menjadi admin; pilih ADMIN_USERNAME lain.',
      );
    }
    // ADMIN_PASSWORD adalah sumber kebenaran. Kalau operator menggantinya
    // (misalnya karena sandi lama bocor), sandi lama harus berhenti berlaku
    // dan semua sesi yang dibuat dengan sandi lama ikut dicabut (K2).
    if (!(await verifyPassword(password, existing.password_hash))) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        await hashPassword(password),
        existing.id,
      );
      revokeAllSessions(db, existing.id);
    }
    return;
  }
  db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')").run(
    username,
    await hashPassword(password),
  );
}
