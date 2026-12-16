import { adminPasswordProblem } from './services/admin.ts';
import { jwtSecretProblem } from './services/token.ts';
import { validateCredentials } from './validators/credentials.ts';

export interface Config {
  port: number;
  dbPath: string;
  jwtSecret: string;
  admin: { username: string; password: string } | null;
}

/** Galat konfigurasi yang membuat server berhenti menyala. */
export class ConfigError extends Error {}

/** Membaca dan memeriksa konfigurasi dari variabel lingkungan. */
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
    dbPath: env.DB_PATH || 'data/anggaran.db',
    jwtSecret: env.JWT_SECRET!,
    admin,
  };
}
