import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuth, requireRole, userToJson } from '../auth.ts';
import type { UserRow } from '../types.ts';

/** Endpoint khusus admin. Semua rute di sini butuh token milik admin. */
export function adminRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireAuth(db), requireRole('admin'));

  router.get('/users', (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all() as unknown as UserRow[];
    res.json(rows.map(userToJson));
  });

  return router;
}
