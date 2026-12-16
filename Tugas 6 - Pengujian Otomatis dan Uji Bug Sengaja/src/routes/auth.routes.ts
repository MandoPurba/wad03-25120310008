import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticate } from '../middleware/authenticate.ts';
import { createLimiter, tooManyRequests } from '../middleware/rateLimit.ts';
import { hashPassword, verifyPassword } from '../services/password.ts';
import { recordSession, revokeSession } from '../services/session.ts';
import type { TokenService } from '../services/token.ts';
import type { UserRow } from '../types.ts';
import { userToJson } from '../utils/serializers.ts';
import { validateCredentials } from '../validators/credentials.ts';

const SQLITE_CONSTRAINT_UNIQUE = 2067;
const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** Rute daftar, masuk, keluar, dan profil sesi. */
export function authRouter(db: DatabaseSync, tokens: TokenService): Router {
  const router = Router();
  const auth = authenticate(db, tokens);

  /** Mencari pengguna berdasarkan nama. */
  const findByUsername = (username: string) =>
    db.prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined;
  /** Mencari pengguna berdasarkan id. */
  const findById = (id: number | bigint) =>
    db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;

  const failedPerAccount = createLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES });
  const failedPerIp = createLimiter({ limit: 50, windowMs: FIFTEEN_MINUTES });

  const registerPerIp = createLimiter({ limit: 10, windowMs: ONE_HOUR });

  router.post('/register', async (req, res) => {
    const ip = req.ip ?? '';
    const wait = registerPerIp.retryAfter(ip);
    if (wait) return tooManyRequests(res, wait, 'mendaftar');
    registerPerIp.hit(ip);

    const { value, errors } = validateCredentials(req.body ?? {});
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    if (findByUsername(value.username)) {
      return res.status(409).json({ error: 'Nama pengguna sudah dipakai.' });
    }
    const passwordHash = await hashPassword(value.password);
    let lastInsertRowid: number | bigint;
    try {
      ({ lastInsertRowid } = db
        .prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'pengguna')")
        .run(value.username, passwordHash));
    } catch (err) {
      if ((err as { errcode?: number }).errcode === SQLITE_CONSTRAINT_UNIQUE) {
        return res.status(409).json({ error: 'Nama pengguna sudah dipakai.' });
      }
      throw err;
    }
    res.status(201).json(userToJson(findById(lastInsertRowid)!));
  });

  router.post('/login', async (req, res) => {
    const { username, password } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'username dan password wajib diisi.' });
    }
    const ip = req.ip ?? '';
    const accountKey = `${ip}|${username.toLowerCase()}`;
    const wait = Math.max(failedPerAccount.retryAfter(accountKey), failedPerIp.retryAfter(ip));
    if (wait) return tooManyRequests(res, wait, 'masuk');

    const user = findByUsername(username);
    const ok = await verifyPassword(password, user?.password_hash);
    if (!user || !ok) {
      failedPerAccount.hit(accountKey);
      failedPerIp.hit(ip);
      return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
    }
    failedPerAccount.reset(accountKey);
    const { token, jti, expiresAt } = await tokens.sign(user);
    recordSession(db, jti, user.id, expiresAt);
    res.json({ token, tokenType: 'Bearer', expiresAt, user: userToJson(user) });
  });

  router.post('/logout', auth, (req, res) => {
    revokeSession(db, req.tokenId!);
    res.status(204).end();
  });

  router.get('/me', auth, (req, res) => {
    res.json(userToJson(req.user!));
  });

  return router;
}
