import { randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import type { Role } from '../types.ts';

/** Masa berlaku token: 1 jam sejak masuk. */
export const TOKEN_TTL_SECONDS = 60 * 60;

/** HS256 butuh kunci minimal 256 bit; 32 karakter ASCII = 256 bit. */
export const JWT_SECRET_MIN = 32;

const ALGORITHM = 'HS256';
const ISSUER = 'tugas5-api';
const AUDIENCE = 'tugas5-api';

// Nilai contoh yang tertulis di dokumentasi tidak boleh dipakai sebagai kunci.
const KNOWN_PLACEHOLDERS = new Set(['ganti-dengan-rahasia-acak', 'secret', 'changeme']);

/** Alasan JWT_SECRET ditolak, atau null bila diterima. */
export function jwtSecretProblem(secret: string | undefined): string | null {
  if (!secret) return 'JWT_SECRET wajib diisi.';
  if (KNOWN_PLACEHOLDERS.has(secret)) return 'JWT_SECRET masih memakai nilai contoh.';
  if (secret.length < JWT_SECRET_MIN) return `JWT_SECRET minimal ${JWT_SECRET_MIN} karakter.`;
  return null;
}

export interface IssuedToken {
  token: string;
  jti: string;
  expiresAt: string;
}

export interface VerifiedToken {
  userId: number;
  jti: string;
}

export interface TokenService {
  sign(user: { id: number; role: Role }): Promise<IssuedToken>;
  /** null untuk token apa pun yang tidak sah: tanda tangan, algoritma, iss/aud, atau kedaluwarsa. */
  verify(token: string): Promise<VerifiedToken | null>;
}

/**
 * Penerbit dan pemeriksa JWT. Kunci hanya datang dari pemanggil (variabel
 * lingkungan JWT_SECRET); tidak ada nilai cadangan di kode.
 */
export function createTokenService(secret: string): TokenService {
  const problem = jwtSecretProblem(secret);
  if (problem) throw new Error(problem);
  const key = new TextEncoder().encode(secret);

  return {
    async sign(user) {
      const jti = randomUUID();
      const now = Math.floor(Date.now() / 1000);
      const exp = now + TOKEN_TTL_SECONDS;
      // `role` hanya informasi untuk klien. Server TIDAK memakainya untuk
      // otorisasi: peran selalu dibaca ulang dari basis data.
      const token = await new SignJWT({ role: user.role })
        .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT' })
        .setSubject(String(user.id))
        .setJti(jti)
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt(now)
        .setExpirationTime(exp)
        .sign(key);
      return { token, jti, expiresAt: new Date(exp * 1000).toISOString() };
    },

    async verify(token) {
      try {
        // algorithms dikunci: token "alg": "none" atau algoritma lain ditolak.
        const { payload } = await jwtVerify(token, key, {
          algorithms: [ALGORITHM],
          issuer: ISSUER,
          audience: AUDIENCE,
          requiredClaims: ['sub', 'jti', 'exp', 'iat'],
        });
        const userId = Number(payload.sub);
        if (!Number.isSafeInteger(userId) || userId <= 0 || !payload.jti) return null;
        return { userId, jti: payload.jti };
      } catch {
        return null;
      }
    },
  };
}
