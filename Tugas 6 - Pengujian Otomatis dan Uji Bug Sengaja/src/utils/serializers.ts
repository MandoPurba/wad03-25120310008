// Baris SQLite -> objek JSON yang dikirim ke klien. Kolom yang tidak boleh
// keluar (misalnya password_hash dan user_id) memang tidak pernah disalin.
import type { AnggaranRow, PengeluaranRow, PublicUser, UserRow } from '../types.ts';

export function userToJson(row: UserRow): PublicUser {
  return { id: row.id, username: row.username, role: row.role, createdAt: row.created_at };
}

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

export function anggaranToJson(row: AnggaranRow) {
  return { id: row.id, kategori: row.kategori, bulan: row.bulan, batas: row.batas };
}
