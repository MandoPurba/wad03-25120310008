import { openDatabase } from './db.ts';
import { createApp } from './app.ts';
import { adminPasswordProblem, ensureAdmin, validateCredentials } from './auth.ts';
import { jwtSecretProblem } from './jwt.ts';

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || 'data/kegiatan.db';

// Kunci JWT hanya dari variabel lingkungan. Tanpa kunci yang layak server
// tidak menyala; tidak ada nilai cadangan yang tertulis di kode.
const { JWT_SECRET } = process.env;
const secretProblem = jwtSecretProblem(JWT_SECRET);
if (secretProblem) {
  console.error(`${secretProblem} Lihat .env.example untuk cara membuatnya.`);
  process.exit(1);
}

const db = openDatabase(DB_PATH);

// Akun admin dibuat dari variabel lingkungan, bukan lewat endpoint daftar.
const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
if (ADMIN_USERNAME && ADMIN_PASSWORD) {
  const { errors } = validateCredentials({ username: ADMIN_USERNAME, password: ADMIN_PASSWORD });
  if (Object.keys(errors).length) {
    console.error('ADMIN_USERNAME/ADMIN_PASSWORD tidak valid:', errors);
    process.exit(1);
  }
  const problem = adminPasswordProblem(ADMIN_PASSWORD);
  if (problem) {
    console.error(`ADMIN_PASSWORD ditolak: ${problem}`);
    process.exit(1);
  }
  try {
    await ensureAdmin(db, ADMIN_USERNAME, ADMIN_PASSWORD);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
} else {
  console.warn('ADMIN_USERNAME/ADMIN_PASSWORD tidak diisi; tidak ada akun admin yang dibuat.');
}

const app = createApp(db, { jwtSecret: JWT_SECRET! });

app.listen(PORT, () => {
  console.log(`API berjalan di http://localhost:${PORT}`);
});
