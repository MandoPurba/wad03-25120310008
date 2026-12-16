import bcrypt from 'bcryptjs';

export const BCRYPT_ROUNDS = 12;

export const BCRYPT_MAX_BYTES = 72;

const DUMMY_HASH = bcrypt.hashSync('kata-sandi-pengganti', BCRYPT_ROUNDS);

/** Membuat hash bcrypt dari sandi. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Mencocokkan sandi dengan hash bcrypt. */
export async function verifyPassword(password: string, hash?: string | null): Promise<boolean> {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
