import express from 'express';
import { todosRouter } from './routes/todos.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { requireAuth } from './auth.js';

/**
 * Membuat aplikasi Express. Basis data disuntikkan dari luar supaya
 * pengujian bisa memakai SQLite di memori.
 */
export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter(db));
  app.use('/api/admin', adminRouter(db));
  app.use('/api/todos', requireAuth(db), todosRouter(db));

  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // Penangan galat terakhir: JSON rusak -> 400, selain itu 500 tanpa detail.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Body bukan JSON yang valid.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Body terlalu besar.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  });

  return app;
}
