import type { AnggaranRow, PengeluaranRow, PublicUser, UserRow } from '../types.ts';

/** Baris pengguna ke JSON tanpa hash sandi. */
export function userToJson(row: UserRow): PublicUser {
  return { id: row.id, username: row.username, role: row.role, createdAt: row.created_at };
}

/** Baris pengeluaran ke JSON tanpa user_id. */
export function pengeluaranToJson(row: PengeluaranRow) {
  return {
    id: row.id,
    kategori: row.kategori,
    jumlah: row.jumlah,
    tanggal: row.tanggal,
    catatan: row.catatan,
    createdAt: row.created_at,
  };
}

/** Baris anggaran ke JSON tanpa user_id. */
export function anggaranToJson(row: AnggaranRow) {
  return { id: row.id, kategori: row.kategori, bulan: row.bulan, batas: row.batas };
}
