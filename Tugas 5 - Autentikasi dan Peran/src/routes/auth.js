import { Router } from 'express';
import {
  createSession,
  deleteSession,
  hashPassword,
  requireAuth,
  userToJson,
  validateCredentials,
  verifyPassword,
} from '../auth.js';

const SQLITE_CONSTRAINT_UNIQUE = 2067;

export function authRouter(db) {
  const router = Router();
  const auth = requireAuth(db);

  const findByUsername = db.prepare('SELECT * FROM users WHERE username = ?');
  const findById = db.prepare('SELECT * FROM users WHERE id = ?');

  // Daftar. Peran selalu 'pengguna'; isian `role` dari klien diabaikan.
  router.post('/register', async (req, res) => {
    const { value, errors } = validateCredentials(req.body ?? {});
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    if (findByUsername.get(value.username)) {
      return res.status(409).json({ error: 'Nama pengguna sudah dipakai.' });
    }
    const passwordHash = await hashPassword(value.password);
    let lastInsertRowid;
    try {
      ({ lastInsertRowid } = db
        .prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'pengguna')")
        .run(value.username, passwordHash));
    } catch (err) {
      // Dua pendaftaran bersamaan dengan nama yang sama lolos pemeriksaan di atas.
      if (err.errcode === SQLITE_CONSTRAINT_UNIQUE) {
        return res.status(409).json({ error: 'Nama pengguna sudah dipakai.' });
      }
      throw err;
    }
    res.status(201).json(userToJson(findById.get(lastInsertRowid)));
  });

  // Masuk. Pesan galat sama untuk nama salah maupun sandi salah.
  router.post('/login', async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'username dan password wajib diisi.' });
    }
    const user = findByUsername.get(username);
    const ok = await verifyPassword(password, user?.password_hash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
    }
    const { token, expiresAt } = createSession(db, user.id);
    res.json({ token, tokenType: 'Bearer', expiresAt, user: userToJson(user) });
  });

  // Keluar: token yang dipakai langsung dihapus dari server.
  router.post('/logout', auth, (req, res) => {
    deleteSession(db, req.token);
    res.status(204).end();
  });

  router.get('/me', auth, (req, res) => {
    res.json(userToJson(req.user));
  });

  return router;
}
