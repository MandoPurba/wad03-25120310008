import { Router } from 'express';
import { requireAuth, requireRole, userToJson } from '../auth.js';

/** Endpoint khusus admin. Semua rute di sini butuh token milik admin. */
export function adminRouter(db) {
  const router = Router();
  router.use(requireAuth(db), requireRole('admin'));

  router.get('/users', (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all();
    res.json(rows.map(userToJson));
  });

  return router;
}
