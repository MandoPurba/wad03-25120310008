// Titik masuk: baca konfigurasi, buka basis data, pastikan admin ada, lalu
// nyalakan server. Konfigurasi yang tidak layak menghentikan server (exit 1).
import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { openDatabase } from './db/database.ts';
import { ensureAdmin } from './services/admin.ts';

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const db = openDatabase(config.dbPath);

if (config.admin) {
  try {
    await ensureAdmin(db, config.admin.username, config.admin.password);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
} else {
  console.warn('ADMIN_USERNAME/ADMIN_PASSWORD tidak diisi; tidak ada akun admin yang dibuat.');
}

createApp(db, { jwtSecret: config.jwtSecret }).listen(config.port, () => {
  console.log(`API berjalan di http://localhost:${config.port}`);
});
