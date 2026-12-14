import { Router, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { userToJson } from '../auth.ts';
import { authorizeSelfOrAdmin } from '../middleware/auth.ts';
import type { TodoRow, UserRow } from '../types.ts';
import { todoToJson } from './todos.ts';

/**
 * Data milik satu pengguna. Dipasang setelah authenticate.
 *
 *   GET /api/users/me    data pengguna yang sedang masuk
 *   GET /api/users/:id   pemilik id itu sendiri, atau admin; selain itu 403
 */
export function usersRouter(db: DatabaseSync): Router {
  const router = Router();

  const findUser = (id: number) =>
    db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
  const findTodos = (userId: number) =>
    db.prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY id').all(userId) as unknown as TodoRow[];

  /** Profil (tanpa hash sandi), kegiatan, dan ringkasannya. */
  function sendUserData(res: Response, user: UserRow) {
    const todos = findTodos(user.id).map(todoToJson);
    const done = todos.filter((t) => t.done).length;
    res.json({
      user: userToJson(user),
      summary: { total: todos.length, done, active: todos.length - done },
      todos,
    });
  }

  // Tidak ada parameter id sama sekali: yang ditampilkan selalu req.user,
  // jadi tidak ada yang bisa diakali dari sisi klien.
  router.get('/me', (req, res) => sendUserData(res, req.user!));

  router.get('/:id', authorizeSelfOrAdmin('id'), (req, res) => {
    // Sampai di sini hanya pemiliknya sendiri atau admin. Bagi admin, id yang
    // tidak ada dijawab 404.
    const id = Number(req.params.id);
    const user = Number.isSafeInteger(id) && id > 0 ? findUser(id) : undefined;
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    sendUserData(res, user);
  });

  return router;
}
