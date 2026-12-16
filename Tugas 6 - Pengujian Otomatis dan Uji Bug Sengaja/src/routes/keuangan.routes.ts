// Rute anggaran, pengeluaran, dan ringkasan. Semuanya dipasang setelah
// authenticate, jadi req.user selalu ada. Rute hanya merangkai tiga lapis:
//   validators/keuangan.ts  -> memeriksa masukan
//   repositories/keuangan.ts -> membaca/menulis basis data
//   services/anggaran.ts     -> menghitung (fungsi murni)
import { Router, type Request, type Response } from 'express';
import type { KeuanganRepo } from '../repositories/keuangan.ts';
import { ringkasBulanan } from '../services/anggaran.ts';
import { anggaranToJson, pengeluaranToJson } from '../utils/serializers.ts';
import {
  isBulanValid,
  parseId,
  PESAN_BULAN,
  validateAnggaran,
  validatePengeluaran,
} from '../validators/keuangan.ts';

const TIDAK_DITEMUKAN = { error: 'Pengeluaran tidak ditemukan.' };

/**
 * Membaca ?bulan=. Mengembalikan undefined bila tidak dikirim, null bila
 * dikirim tetapi salah (sudah dijawab 400), atau bulan yang valid.
 */
export function bacaBulan(req: Request, res: Response, { wajib }: { wajib: boolean }) {
  const bulan = req.query.bulan;
  if (bulan === undefined && !wajib) return undefined;
  if (!isBulanValid(bulan)) {
    res.status(400).json({ error: 'Data tidak valid.', details: { bulan: PESAN_BULAN } });
    return null;
  }
  return bulan;
}

/** Ringkasan bulanan seorang pengguna: data dari repo, angka dari fungsi murni. */
export function buatRingkasan(repo: KeuanganRepo, userId: number, bulan: string) {
  return ringkasBulanan(bulan, repo.daftarAnggaran(userId, bulan), repo.daftarPengeluaran(userId, bulan));
}

export function pengeluaranRouter(repo: KeuanganRepo): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const bulan = bacaBulan(req, res, { wajib: false });
    if (bulan === null) return;
    res.json(repo.daftarPengeluaran(req.user!.id, bulan).map(pengeluaranToJson));
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const row = id ? repo.cariPengeluaran(req.user!.id, id) : undefined;
    if (!row) return res.status(404).json(TIDAK_DITEMUKAN);
    res.json(pengeluaranToJson(row));
  });

  router.post('/', (req, res) => {
    const { value, errors } = validatePengeluaran(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const row = repo.tambahPengeluaran(req.user!.id, value);
    res.status(201).location(`/api/pengeluaran/${row.id}`).json(pengeluaranToJson(row));
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id || !repo.hapusPengeluaran(req.user!.id, id)) return res.status(404).json(TIDAK_DITEMUKAN);
    res.status(204).end();
  });

  return router;
}

export function anggaranRouter(repo: KeuanganRepo): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const bulan = bacaBulan(req, res, { wajib: false });
    if (bulan === null) return;
    res.json(repo.daftarAnggaran(req.user!.id, bulan).map(anggaranToJson));
  });

  // PUT karena idempoten: (kategori, bulan) yang sama mengganti batasnya.
  // 201 bila baru dibuat, 200 bila mengganti batas yang sudah ada.
  router.put('/', (req, res) => {
    const { value, errors } = validateAnggaran(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const { row, dibuat } = repo.simpanAnggaran(req.user!.id, value);
    res.status(dibuat ? 201 : 200).json(anggaranToJson(row));
  });

  return router;
}

export function ringkasanRouter(repo: KeuanganRepo): Router {
  const router = Router();
  router.get('/', (req, res) => {
    const bulan = bacaBulan(req, res, { wajib: true });
    if (!bulan) return;
    res.json(buatRingkasan(repo, req.user!.id, bulan));
  });
  return router;
}
