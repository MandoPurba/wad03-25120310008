// Semua konfigurasi dibaca dan diperiksa di satu tempat, dari variabel
// lingkungan (.env). Rahasia tidak pernah punya nilai cadangan di kode.
import { adminPasswordProblem } from './services/admin.ts';
import { jwtSecretProblem } from './services/token.ts';
import { validateCredentials } from './validators/credentials.ts';

export interface Config {
  port: number;
  dbPath: string;
  jwtSecret: string;
  /** null bila ADMIN_USERNAME/ADMIN_PASSWORD tidak diisi: tidak ada admin yang dibuat. */
  admin: { username: string; password: string } | null;
}

/** Konfigurasi yang tidak layak: server harus berhenti dengan pesan ini. */
export class ConfigError extends Error {}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const secretProblem = jwtSecretProblem(env.JWT_SECRET);
  if (secretProblem) {
    throw new ConfigError(`${secretProblem} Lihat .env.example untuk cara membuatnya.`);
  }

  let admin: Config['admin'] = null;
  const { ADMIN_USERNAME, ADMIN_PASSWORD } = env;
  if (ADMIN_USERNAME && ADMIN_PASSWORD) {
    const { errors } = validateCredentials({ username: ADMIN_USERNAME, password: ADMIN_PASSWORD });
    if (Object.keys(errors).length) {
      throw new ConfigError(`ADMIN_USERNAME/ADMIN_PASSWORD tidak valid: ${Object.values(errors).join(' ')}`);
    }
    const problem = adminPasswordProblem(ADMIN_PASSWORD);
    if (problem) throw new ConfigError(`ADMIN_PASSWORD ditolak: ${problem}`);
    admin = { username: ADMIN_USERNAME, password: ADMIN_PASSWORD };
  }

  return {
    port: Number(env.PORT) || 3000,
    dbPath: env.DB_PATH || 'data/kegiatan.db',
    jwtSecret: env.JWT_SECRET!,
    admin,
  };
}
