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
  jwtSecret: string;
}

/** Merakit aplikasi Express: middleware, semua rute, dan penangan galat. */
export function createApp(db: DatabaseSync, config: AppConfig): Express {
  const tokens = createTokenService(config.jwtSecret);
  const requireLogin = authenticate(db, tokens);
  const repo = keuanganRepo(db);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter(db, tokens));
  app.use('/api/users', requireLogin, usersRouter(db));
  app.use('/api/pengeluaran', requireLogin, pengeluaranRouter(repo));
  app.use('/api/anggaran', requireLogin, anggaranRouter(repo));
  app.use('/api/ringkasan', requireLogin, ringkasanRouter(repo));
  app.use('/api/admin', requireLogin, adminRouter(db, repo));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
