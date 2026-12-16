import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authorizeSelfOrAdmin } from '../middleware/authorize.ts';
import type { UserRow } from '../types.ts';
import { userToJson } from '../utils/serializers.ts';
import { parseId } from '../validators/keuangan.ts';

/**
 * Profil satu pengguna. Dipasang setelah authenticate.
 *
 *   GET /api/users/me    pengguna yang sedang masuk
 *   GET /api/users/:id   pemilik id itu sendiri, atau admin; selain itu 403
 */
export function usersRouter(db: DatabaseSync): Router {
  const router = Router();

  // Tidak ada parameter id sama sekali: yang ditampilkan selalu req.user,
  // jadi tidak ada yang bisa diakali dari sisi klien.
  router.get('/me', (req, res) => {
    res.json({ user: userToJson(req.user!) });
  });

  router.get('/:id', authorizeSelfOrAdmin('id'), (req, res) => {
    // Sampai di sini hanya pemiliknya sendiri atau admin. Bagi admin, id yang
    // tidak ada dijawab 404.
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
