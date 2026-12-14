import express, { type ErrorRequestHandler, type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { todosRouter } from './routes/todos.ts';
import { authRouter } from './routes/auth.ts';
import { adminRouter } from './routes/admin.ts';
import { createTokenService } from './jwt.ts';
import { authenticate } from './middleware/auth.ts';
import { usersRouter } from './routes/users.ts';

export interface AppConfig {
  /** Kunci HS256 untuk JWT, dari variabel lingkungan JWT_SECRET. */
  jwtSecret: string;
}

/**
 * Membuat aplikasi Express. Basis data disuntikkan dari luar supaya
 * pengujian bisa memakai SQLite di memori.
 */
export function createApp(db: DatabaseSync, config: AppConfig): Express {
  const tokens = createTokenService(config.jwtSecret);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter(db, tokens));
  app.use('/api/admin', adminRouter(db, tokens));
  app.use('/api/users', authenticate(db, tokens), usersRouter(db));
  app.use('/api/todos', authenticate(db, tokens), todosRouter(db));

  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // Penangan galat terakhir: JSON rusak -> 400, selain itu 500 tanpa detail.
  const onError: ErrorRequestHandler = (err, req, res, next) => {
    const type = (err as { type?: string }).type;
    if (type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Body bukan JSON yang valid.' });
      return;
    }
    if (type === 'entity.too.large') {
      res.status(413).json({ error: 'Body terlalu besar.' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  };
  app.use(onError);

  return app;
}
