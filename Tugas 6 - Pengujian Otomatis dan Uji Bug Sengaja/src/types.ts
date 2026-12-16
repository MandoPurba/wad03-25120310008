export type Role = 'admin' | 'pengguna';

export const KATEGORI = ['makan', 'transportasi', 'kos', 'pendidikan', 'hiburan', 'lainnya'] as const;
export type Kategori = (typeof KATEGORI)[number];

export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export interface AnggaranRow {
  id: number;
  user_id: number;
  kategori: Kategori;
  bulan: string;
  batas: number;
  created_at: string;
}

export interface PengeluaranRow {
  id: number;
  user_id: number;
  kategori: Kategori;
  jumlah: number;
  tanggal: string;
  catatan: string;
  created_at: string;
}

export interface PublicUser {
  id: number;
  username: string;
  role: Role;
  createdAt: string;
}

export type FieldErrors = Record<string, string>;

declare global {
  namespace Express {
    interface Request {
      user?: UserRow;
      tokenId?: string;
    }
  }
}
