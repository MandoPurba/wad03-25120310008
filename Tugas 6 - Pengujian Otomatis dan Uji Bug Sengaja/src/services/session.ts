// Catatan JWT yang masih berlaku (lewat klaim jti). JWT sendiri tidak bisa
// ditarik kembali; tabel sessions inilah yang membuat keluar dan pencabutan
// sesi bekerja. Pemeriksaannya ada di middleware/authenticate.ts.
import type { DatabaseSync } from 'node:sqlite';

/** Mencatat JWT yang baru diterbitkan. Sesi yang sudah kedaluwarsa dibersihkan sekalian. */
export function recordSession(db: DatabaseSync, jti: string, userId: number, expiresAt: string): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (jti, user_id, expires_at) VALUES (?, ?, ?)').run(jti, userId, expiresAt);
}

/** Mencabut satu JWT (dipakai saat keluar). */
export function revokeSession(db: DatabaseSync, jti: string): void {
  db.prepare('DELETE FROM sessions WHERE jti = ?').run(jti);
}

/** Mencabut semua JWT milik satu pengguna (dipakai saat sandi admin diganti). */
export function revokeAllSessions(db: DatabaseSync, userId: number): void {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}
