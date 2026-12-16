import type { DatabaseSync } from 'node:sqlite';
import type { UserRow } from '../types.ts';
import { hashPassword, verifyPassword } from './password.ts';
import { revokeAllSessions } from './session.ts';

const KNOWN_PLACEHOLDERS = new Set(['ganti-dengan-sandi-kuat']);
export const ADMIN_PASSWORD_MIN = 12;

/** Alasan sandi admin ditolak, atau null bila diterima. */
export function adminPasswordProblem(password: string): string | null {
  if (KNOWN_PLACEHOLDERS.has(password)) {
    return 'masih memakai nilai contoh dari .env.example.';
  }
  if (password.length < ADMIN_PASSWORD_MIN) {
    return `sandi admin minimal ${ADMIN_PASSWORD_MIN} karakter.`;
  }
  return null;
}

/** Memastikan akun admin dari variabel lingkungan ada dan sandinya terbaru. */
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
