import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { FieldErrors, PublicUser, Role, UserRow } from './types.ts';

export const ROLES: readonly Role[] = ['admin', 'pengguna'];

/** Faktor biaya bcrypt. 12 cukup lambat untuk menahan tebakan massal. */
export const BCRYPT_ROUNDS = 12;

/** Lama sebuah sesi berlaku sejak masuk. */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Hash pengganti untuk nama pengguna yang tidak ada, supaya waktu respons
// masuk tidak membocorkan apakah sebuah akun terdaftar.
const DUMMY_HASH = bcrypt.hashSync('kata-sandi-pengganti', BCRYPT_ROUNDS);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Batas bcrypt: byte setelah ke-72 diabaikan diam-diam oleh algoritmanya. */
export const BCRYPT_MAX_BYTES = 72;

/**
 * Sandi lebih dari 72 byte tidak mungkin terdaftar (ditolak saat daftar),
 * tetapi bcrypt akan memotongnya lalu menganggapnya cocok. Jadi sandi seperti
 * itu langsung dianggap salah. Bcrypt tetap dijalankan pada hash pengganti
 * supaya waktu responsnya sama dengan sandi salah biasa.
 */
export async function verifyPassword(password: string, hash?: string | null): Promise<boolean> {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}

const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;

/**
 * Memeriksa nama pengguna dan kata sandi untuk pendaftaran.
 * Batas 72 byte adalah batas bcrypt: byte setelahnya diabaikan diam-diam,
 * jadi lebih jujur ditolak daripada dipotong.
 * Mengembalikan { value, errors }.
 */
export function validateCredentials(body: unknown): {
  value: { username: string; password: string };
  errors: FieldErrors;
} {
  const errors: FieldErrors = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { value: { username: '', password: '' }, errors: { body: 'Body harus berupa objek JSON.' } };
  }
  const { username, password } = body as Record<string, unknown>;
  if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
    errors.username = 'Nama pengguna 3–30 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.';
  }
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES
  ) {
    errors.password = 'Kata sandi minimal 8 karakter dan maksimal 72 byte.';
  }
  return { value: { username: String(username), password: String(password) }, errors };
}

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

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Baris pengguna -> objek JSON. Hash kata sandi tidak pernah ikut dikirim. */
export function userToJson(row: UserRow): PublicUser {
  return { id: row.id, username: row.username, role: row.role, createdAt: row.created_at };
}

/**
 * Membuat sesi baru dan mengembalikan token mentahnya. Token mentah hanya
 * diberikan sekali ke klien; basis data menyimpan hash-nya saja.
 */
export function createSession(db: DatabaseSync, userId: number): { token: string; expiresAt: string } {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    hashToken(token),
    userId,
    expiresAt,
  );
  return { token, expiresAt };
}

export function deleteSession(db: DatabaseSync, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

function bearerToken(req: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') ?? '');
  return match?.[1] ?? null;
}

/**
 * Middleware: mewajibkan header `Authorization: Bearer <token>` yang sah dan
 * belum kedaluwarsa. Mengisi `req.user` dan `req.token`.
 */
export function requireAuth(db: DatabaseSync): RequestHandler {
  const findSession = db.prepare(
    `SELECT users.* FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  );
  return (req: Request, res: Response, next: NextFunction) => {
    const token = bearerToken(req);
    const user = token
      ? (findSession.get(hashToken(token), new Date().toISOString()) as UserRow | undefined)
      : undefined;
    if (!token || !user) {
      res
        .status(401)
        .set('WWW-Authenticate', 'Bearer')
        .json({ error: 'Belum masuk atau sesi sudah tidak berlaku.' });
      return;
    }
    req.user = user;
    req.token = token;
    next();
  };
}

/** Middleware: dipasang setelah requireAuth; menolak peran selain yang diizinkan. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke sumber ini.' });
      return;
    }
    next();
  };
}

/**
 * Memastikan akun admin ada (dipakai saat server dinyalakan). Akun admin
 * tidak bisa dibuat lewat endpoint daftar, jadi ini satu-satunya jalurnya.
 *
 * Nama yang sudah dipakai akun biasa TIDAK dinaikkan menjadi admin: akun itu
 * bisa saja didaftarkan orang lain lewat /register sebelum server diberi
 * ADMIN_USERNAME, dan menaikkannya berarti menyerahkan peran admin kepada
 * pemilik sandi akun itu. Server menolak menyala dan operator harus memilih
 * nama lain atau menangani akun itu secara manual.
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
    // dan semua sesi yang dibuat dengan sandi lama ikut dicabut.
    if (!(await verifyPassword(password, existing.password_hash))) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        await hashPassword(password),
        existing.id,
      );
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
    }
    return;
  }
  db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')").run(
    username,
    await hashPassword(password),
  );
}
