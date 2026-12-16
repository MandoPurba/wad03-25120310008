import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authorize } from '../middleware/authorize.ts';
import type { KeuanganRepo } from '../repositories/keuangan.ts';
import type { UserRow } from '../types.ts';
import { userToJson } from '../utils/serializers.ts';
import { parseId } from '../validators/keuangan.ts';
import { bacaBulan, buatRingkasan } from './keuangan.routes.ts';

/**
 * Endpoint khusus admin. Dipasang setelah authenticate (401), lalu setiap
 * rute di sini masih harus lolos authorize('admin') (403).
 *
 *   GET /api/admin/users                          daftar pengguna
 *   GET /api/admin/users/:id/ringkasan?bulan=     ringkasan pengguna mana pun
 */
export function adminRouter(db: DatabaseSync, repo: KeuanganRepo): Router {
  const router = Router();
  router.use(authorize('admin'));

  router.get('/users', (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all() as unknown as UserRow[];
    res.json(rows.map(userToJson));
  });

  router.get('/users/:id/ringkasan', (req, res) => {
    const id = parseId(req.params.id);
    const user = id ? (db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined) : undefined;
    if (!user) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    const bulan = bacaBulan(req, res, { wajib: true });
    if (!bulan) return;
    res.json({ user: userToJson(user), ringkasan: buatRingkasan(repo, user.id, bulan) });
  });

  return router;
}
