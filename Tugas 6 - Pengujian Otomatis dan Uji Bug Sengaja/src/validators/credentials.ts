import { BCRYPT_MAX_BYTES } from '../services/password.ts';
import type { FieldErrors } from '../types.ts';

const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;

/**
 * Memeriksa nama pengguna dan kata sandi untuk pendaftaran.
 * Batas 72 byte adalah batas bcrypt: byte setelahnya diabaikan diam-diam,
 * jadi lebih jujur ditolak daripada dipotong.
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
