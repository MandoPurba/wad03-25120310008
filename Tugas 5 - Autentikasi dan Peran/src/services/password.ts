// Hash dan verifikasi kata sandi dengan bcrypt.
import bcrypt from 'bcryptjs';

/** Faktor biaya bcrypt. 12 cukup lambat untuk menahan tebakan massal. */
export const BCRYPT_ROUNDS = 12;

/** Batas bcrypt: byte setelah ke-72 diabaikan diam-diam oleh algoritmanya. */
export const BCRYPT_MAX_BYTES = 72;

// Hash pengganti untuk nama pengguna yang tidak ada, supaya waktu respons
// masuk tidak membocorkan apakah sebuah akun terdaftar.
const DUMMY_HASH = bcrypt.hashSync('kata-sandi-pengganti', BCRYPT_ROUNDS);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Sandi lebih dari 72 byte tidak mungkin terdaftar (ditolak saat daftar),
 * tetapi bcrypt akan memotongnya lalu menganggapnya cocok. Jadi sandi seperti
 * itu langsung dianggap salah. Bcrypt tetap dijalankan pada hash pengganti
 * supaya waktu responsnya sama dengan sandi salah biasa.
 */
export async function verifyPassword(password: string, hash?: string | null): Promise<boolean> {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
