import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authorizeSelfOrAdmin } from '../middleware/authorize.ts';
import type { UserRow } from '../types.ts';
import { userToJson } from '../utils/serializers.ts';
import { parseId } from '../validators/keuangan.ts';

/** Rute profil: diri sendiri, atau pengguna lain khusus admin. */
export function usersRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/me', (req, res) => {
    res.json({ user: userToJson(req.user!) });
  });

  router.get('/:id', authorizeSelfOrAdmin('id'), (req, res) => {
    const id = parseId(req.params.id);
    const user = id ? (db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined) : undefined;
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json({ user: userToJson(user) });
  });

  return router;
}
