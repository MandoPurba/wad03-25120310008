import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authorize } from '../middleware/authorize.ts';
import type { UserRow } from '../types.ts';
import { userToJson } from '../utils/serializers.ts';

/**
 * Endpoint khusus admin. Dipasang setelah authenticate (401), lalu setiap
 * rute di sini masih harus lolos authorize('admin') (403).
 */
export function adminRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(authorize('admin'));

  router.get('/users', (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all() as unknown as UserRow[];
    res.json(rows.map(userToJson));
  });

  return router;
}
