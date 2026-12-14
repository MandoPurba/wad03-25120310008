// Middleware autentikasi dan otorisasi.
//
//   authenticate          siapa Anda?           gagal -> 401 + WWW-Authenticate
//   authorize(...roles)   peran Anda cukup?     gagal -> 403
//   authorizeSelfOrAdmin  data ini milik Anda?  gagal -> 403
//
// Urutannya selalu authenticate dulu, baru salah satu authorize: 401 berarti
// "belum dikenal", 403 berarti "dikenal, tetapi tidak berhak".
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { TokenService } from '../jwt.ts';
import type { Role, UserRow } from '../types.ts';

const FORBIDDEN = { error: 'Anda tidak memiliki akses ke sumber ini.' };

function bearerToken(req: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') ?? '');
  return match?.[1] ?? null;
}

/**
 * Mewajibkan header `Authorization: Bearer <JWT>`.
 * Token harus (1) bertanda tangan sah dengan HS256, belum kedaluwarsa, dan
 * iss/aud-nya cocok, lalu (2) jti-nya masih tercatat untuk pengguna yang sama
 * (belum keluar / belum dicabut). Pengguna dan perannya dibaca dari basis
 * data, bukan dari isi token. Mengisi `req.user` dan `req.tokenId`.
 */
export function authenticate(db: DatabaseSync, tokens: TokenService): RequestHandler {
  const findSession = db.prepare(
    `SELECT users.* FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.jti = ? AND sessions.user_id = ? AND sessions.expires_at > ?`,
  );
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = bearerToken(req);
    const claims = token ? await tokens.verify(token) : null;
    const user = claims
      ? (findSession.get(claims.jti, claims.userId, new Date().toISOString()) as UserRow | undefined)
      : undefined;
    if (!claims || !user) {
      res
        .status(401)
        .set('WWW-Authenticate', 'Bearer')
        .json({ error: 'Belum masuk atau sesi sudah tidak berlaku.' });
      return;
    }
    req.user = user;
    req.tokenId = claims.jti;
    next();
  };
}

/** Hanya peran yang disebut yang boleh lewat. Dipasang setelah authenticate. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json(FORBIDDEN);
      return;
    }
    next();
  };
}

/**
 * Hanya pemilik data (`:param` sama dengan id pengguna yang masuk) atau admin
 * yang boleh lewat. Dipasang setelah authenticate.
 *
 * Keputusannya diambil dari id di URL saja, SEBELUM basis data dibaca. Jadi
 * pengguna biasa mendapat 403 yang sama untuk id milik orang lain maupun id
 * yang tidak ada, dan tidak bisa memakai endpoint ini untuk menebak id mana
 * yang terdaftar.
 */
export function authorizeSelfOrAdmin(param = 'id'): RequestHandler {
  return (req, res, next) => {
    const user = req.user;
    const isSelf = user !== undefined && String(user.id) === req.params[param];
    if (!user || !(isSelf || user.role === 'admin')) {
      res.status(403).json(FORBIDDEN);
      return;
    }
    next();
  };
}
