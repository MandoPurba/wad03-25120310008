import type { DatabaseSync } from 'node:sqlite';

/** Mencatat sesi (jti) yang baru dibuat. */
export function recordSession(db: DatabaseSync, jti: string, userId: number, expiresAt: string): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (jti, user_id, expires_at) VALUES (?, ?, ?)').run(jti, userId, expiresAt);
}

/** Mencabut satu sesi. */
export function revokeSession(db: DatabaseSync, jti: string): void {
  db.prepare('DELETE FROM sessions WHERE jti = ?').run(jti);
}

/** Mencabut semua sesi seorang pengguna. */
export function revokeAllSessions(db: DatabaseSync, userId: number): void {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}
