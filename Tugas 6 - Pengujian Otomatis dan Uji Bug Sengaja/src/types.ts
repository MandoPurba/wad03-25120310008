export type Role = 'admin' | 'pengguna';

/** Kategori pengeluaran yang diterima. Urutan ini juga urutan di ringkasan. */
export const KATEGORI = ['makan', 'transportasi', 'kos', 'pendidikan', 'hiburan', 'lainnya'] as const;
export type Kategori = (typeof KATEGORI)[number];

/** Baris tabel users apa adanya dari SQLite. */
export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

/** Baris tabel anggaran: batas belanja satu kategori untuk satu bulan. */
export interface AnggaranRow {
  id: number;
  user_id: number;
  kategori: Kategori;
  /** YYYY-MM */
  bulan: string;
  /** Rupiah, bilangan bulat > 0. */
  batas: number;
  created_at: string;
}

/** Baris tabel pengeluaran. */
export interface PengeluaranRow {
  id: number;
  user_id: number;
  kategori: Kategori;
  /** Rupiah, bilangan bulat > 0. */
  jumlah: number;
  /** YYYY-MM-DD */
  tanggal: string;
  catatan: string;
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
