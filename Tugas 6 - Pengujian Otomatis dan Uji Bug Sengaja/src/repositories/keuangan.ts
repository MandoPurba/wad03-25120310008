// Semua kueri anggaran dan pengeluaran ada di sini. Rute tidak menulis SQL
// sendiri, dan perhitungan tidak pernah dilakukan di SQL: angka dihitung oleh
// fungsi murni di services/anggaran.ts supaya bisa diuji unit.
//
// Setiap kueri disaring dengan user_id. Baris milik orang lain diperlakukan
// sama seperti baris yang tidak ada.
import type { DatabaseSync } from 'node:sqlite';
import type { AnggaranRow, PengeluaranRow } from '../types.ts';
import type { AnggaranInput, PengeluaranInput } from '../validators/keuangan.ts';

export function keuanganRepo(db: DatabaseSync) {
  const cariPengeluaran = (userId: number, id: number | bigint) =>
    db.prepare('SELECT * FROM pengeluaran WHERE id = ? AND user_id = ?').get(id, userId) as
      | PengeluaranRow
      | undefined;

  return {
    cariPengeluaran,

    /** Pengeluaran milik pengguna, urut tanggal; `bulan` (YYYY-MM) opsional. */
    daftarPengeluaran(userId: number, bulan?: string): PengeluaranRow[] {
      return (
        bulan
          ? db
              .prepare(
                'SELECT * FROM pengeluaran WHERE user_id = ? AND substr(tanggal, 1, 7) = ? ORDER BY tanggal, id',
              )
              .all(userId, bulan)
          : db.prepare('SELECT * FROM pengeluaran WHERE user_id = ? ORDER BY tanggal, id').all(userId)
      ) as unknown as PengeluaranRow[];
    },

    tambahPengeluaran(userId: number, v: PengeluaranInput): PengeluaranRow {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO pengeluaran (user_id, kategori, jumlah, tanggal, catatan) VALUES (?, ?, ?, ?, ?)')
        .run(userId, v.kategori, v.jumlah, v.tanggal, v.catatan);
      return cariPengeluaran(userId, lastInsertRowid)!;
    },

    /** true bila ada baris yang terhapus. */
    hapusPengeluaran(userId: number, id: number): boolean {
      return db.prepare('DELETE FROM pengeluaran WHERE id = ? AND user_id = ?').run(id, userId).changes > 0;
    },

    daftarAnggaran(userId: number, bulan?: string): AnggaranRow[] {
      return (
        bulan
          ? db.prepare('SELECT * FROM anggaran WHERE user_id = ? AND bulan = ? ORDER BY bulan, id').all(userId, bulan)
          : db.prepare('SELECT * FROM anggaran WHERE user_id = ? ORDER BY bulan, id').all(userId)
      ) as unknown as AnggaranRow[];
    },

    /** Membuat atau mengganti batas (kategori, bulan). `dibuat` false berarti diganti. */
    simpanAnggaran(userId: number, v: AnggaranInput): { row: AnggaranRow; dibuat: boolean } {
      const find = () =>
        db
          .prepare('SELECT * FROM anggaran WHERE user_id = ? AND kategori = ? AND bulan = ?')
          .get(userId, v.kategori, v.bulan) as AnggaranRow | undefined;
      const lama = find();
      if (lama) {
        db.prepare('UPDATE anggaran SET batas = ? WHERE id = ?').run(v.batas, lama.id);
      } else {
        db.prepare('INSERT INTO anggaran (user_id, kategori, bulan, batas) VALUES (?, ?, ?, ?)').run(
          userId,
          v.kategori,
          v.bulan,
          v.batas,
        );
      }
      return { row: find()!, dibuat: !lama };
    },
  };
}

export type KeuanganRepo = ReturnType<typeof keuanganRepo>;
