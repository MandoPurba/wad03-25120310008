import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { userToJson } from '../auth.ts';
import type { TokenService } from '../jwt.ts';
import { authenticate, authorize } from '../middleware/auth.ts';
import type { UserRow } from '../types.ts';

/** Endpoint khusus admin. Semua rute di sini butuh token milik admin. */
export function adminRouter(db: DatabaseSync, tokens: TokenService): Router {
  const router = Router();
  router.use(authenticate(db, tokens), authorize('admin'));

  router.get('/users', (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all() as unknown as UserRow[];
    res.json(rows.map(userToJson));
  });

  return router;
}
