import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { TokenService } from '../services/token.ts';
import type { UserRow } from '../types.ts';

/** Mengambil token dari header Authorization: Bearer. */
function bearerToken(req: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') ?? '');
  return match?.[1] ?? null;
}

/** Middleware 401: memastikan token sah lalu mengisi req.user. */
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
