// Merakit aplikasi Express: middleware global, rute, lalu penangan galat.
// Basis data dan kunci disuntikkan dari luar supaya pengujian bisa memakai
// SQLite di memori dan kunci acak.
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticate } from './middleware/authenticate.ts';
import { errorHandler, notFound } from './middleware/errorHandler.ts';
import { adminRouter } from './routes/admin.routes.ts';
import { authRouter } from './routes/auth.routes.ts';
import { anggaranRouter, pengeluaranRouter, ringkasanRouter } from './routes/keuangan.routes.ts';
import { usersRouter } from './routes/users.routes.ts';
import { keuanganRepo } from './repositories/keuangan.ts';
import { createTokenService } from './services/token.ts';

export interface AppConfig {
  /** Kunci HS256 untuk JWT, dari variabel lingkungan JWT_SECRET. */
  jwtSecret: string;
}

export function createApp(db: DatabaseSync, config: AppConfig): Express {
  const tokens = createTokenService(config.jwtSecret);
  const requireLogin = authenticate(db, tokens);
  const repo = keuanganRepo(db);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  //       path            middleware      router
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter(db, tokens)); // publik, kecuali /logout dan /me
  app.use('/api/users', requireLogin, usersRouter(db));
  app.use('/api/pengeluaran', requireLogin, pengeluaranRouter(repo));
  app.use('/api/anggaran', requireLogin, anggaranRouter(repo));
  app.use('/api/ringkasan', requireLogin, ringkasanRouter(repo));
  app.use('/api/admin', requireLogin, adminRouter(db, repo)); // + authorize('admin') di dalam

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
