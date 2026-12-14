export type Role = 'admin' | 'pengguna';
export type Priority = 'rendah' | 'sedang' | 'tinggi';

/** Baris tabel users apa adanya dari SQLite. */
export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

/** Baris tabel todos apa adanya dari SQLite. */
export interface TodoRow {
  id: number;
  user_id: number | null;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
  done: 0 | 1;
  created_at: string;
}

/** Bentuk pengguna yang dikirim ke klien (tanpa hash sandi). */
export interface PublicUser {
  id: number;
  username: string;
  role: Role;
  createdAt: string;
}

export type FieldErrors = Record<string, string>;

// req.user dan req.tokenId (klaim jti) diisi oleh middleware autentikasi.
declare global {
  namespace Express {
    interface Request {
      user?: UserRow;
      tokenId?: string;
    }
  }
}
