import type { DatabaseSync } from 'node:sqlite';
import type { AnggaranRow, PengeluaranRow } from '../types.ts';
import type { AnggaranInput, PengeluaranInput } from '../validators/keuangan.ts';

/** Kumpulan kueri anggaran dan pengeluaran, selalu disaring per pengguna. */
export function keuanganRepo(db: DatabaseSync) {
  /** Satu pengeluaran milik pengguna, atau undefined. */
  const cariPengeluaran = (userId: number, id: number | bigint) =>
    db.prepare('SELECT * FROM pengeluaran WHERE id = ? AND user_id = ?').get(id, userId) as
      | PengeluaranRow
      | undefined;

  return {
    cariPengeluaran,

    /** Pengeluaran milik pengguna urut tanggal, bisa disaring per bulan. */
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

    /** Menyimpan pengeluaran baru dan mengembalikan barisnya. */
    tambahPengeluaran(userId: number, v: PengeluaranInput): PengeluaranRow {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO pengeluaran (user_id, kategori, jumlah, tanggal, catatan) VALUES (?, ?, ?, ?, ?)')
        .run(userId, v.kategori, v.jumlah, v.tanggal, v.catatan);
      return cariPengeluaran(userId, lastInsertRowid)!;
    },

    /** Menghapus pengeluaran milik pengguna; true bila ada yang terhapus. */
    hapusPengeluaran(userId: number, id: number): boolean {
      return db.prepare('DELETE FROM pengeluaran WHERE id = ? AND user_id = ?').run(id, userId).changes > 0;
    },

    /** Anggaran milik pengguna, bisa disaring per bulan. */
    daftarAnggaran(userId: number, bulan?: string): AnggaranRow[] {
      return (
        bulan
          ? db.prepare('SELECT * FROM anggaran WHERE user_id = ? AND bulan = ? ORDER BY bulan, id').all(userId, bulan)
          : db.prepare('SELECT * FROM anggaran WHERE user_id = ? ORDER BY bulan, id').all(userId)
      ) as unknown as AnggaranRow[];
    },

    /** Membuat atau mengganti batas anggaran (kategori, bulan). */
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
