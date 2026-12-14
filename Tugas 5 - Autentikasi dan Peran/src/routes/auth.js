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
import { createLimiter, tooManyRequests } from '../rateLimit.js';

const SQLITE_CONSTRAINT_UNIQUE = 2067;
const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

export function authRouter(db) {
  const router = Router();
  const auth = requireAuth(db);

  const findByUsername = db.prepare('SELECT * FROM users WHERE username = ?');
  const findById = db.prepare('SELECT * FROM users WHERE id = ?');

  // Sandi salah dihitung per (IP, nama pengguna): 5 kali per 15 menit.
  // Kuncinya menyertakan IP supaya orang dari alamat lain tidak bisa sengaja
  // mengunci akun korban. Batas per IP saja (50 kali) menahan penyerang yang
  // mencoba satu sandi umum ke banyak akun (password spraying).
  const failedPerAccount = createLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES });
  const failedPerIp = createLimiter({ limit: 50, windowMs: FIFTEEN_MINUTES });

  // Jawaban 409 "Nama pengguna sudah dipakai" tidak bisa dihilangkan (nama
  // harus unik, dan pengguna perlu tahu kenapa gagal), jadi /register bisa
  // dipakai untuk mengecek nama mana yang terdaftar. Yang bisa dilakukan:
  // membatasi jumlahnya supaya tidak bisa dilakukan massal.
  const registerPerIp = createLimiter({ limit: 10, windowMs: ONE_HOUR });

  // Daftar. Peran selalu 'pengguna'; isian `role` dari klien diabaikan.
  router.post('/register', async (req, res) => {
    const wait = registerPerIp.retryAfter(req.ip);
    if (wait) return tooManyRequests(res, wait, 'mendaftar');
    registerPerIp.hit(req.ip);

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
    // Diperiksa sebelum bcrypt, dan berlaku sama untuk akun yang ada maupun
    // tidak ada, jadi 429 tidak membocorkan apakah sebuah akun terdaftar.
    const accountKey = `${req.ip}|${username.toLowerCase()}`;
    const wait = Math.max(failedPerAccount.retryAfter(accountKey), failedPerIp.retryAfter(req.ip));
    if (wait) return tooManyRequests(res, wait, 'masuk');

    const user = findByUsername.get(username);
    const ok = await verifyPassword(password, user?.password_hash);
    if (!user || !ok) {
      failedPerAccount.hit(accountKey);
      failedPerIp.hit(req.ip);
      return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
    }
    failedPerAccount.reset(accountKey);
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
