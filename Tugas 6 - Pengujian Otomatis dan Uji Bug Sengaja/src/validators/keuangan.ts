// Validasi masukan untuk anggaran dan pengeluaran. Fungsi-fungsi di sini
// murni: menerima nilai mentah dari klien, mengembalikan nilai bersih dan
// daftar galat per kolom. Tidak ada yang dilempar untuk masukan yang salah.
import { KATEGORI, type FieldErrors, type Kategori } from '../types.ts';

/** Batas atas jumlah dan batas anggaran: 1 miliar rupiah. */
export const UANG_MAKS = 1_000_000_000;
export const CATATAN_MAKS = 200;

const TANGGAL_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const BULAN_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Tanggal kalender YYYY-MM-DD yang benar-benar ada.
 * Date.parse tidak dipakai karena menerima "2026-02-30" (menjadi 2 Maret).
 */
export function isTanggalValid(nilai: unknown): nilai is string {
  if (typeof nilai !== 'string') return false;
  const cocok = TANGGAL_RE.exec(nilai);
  if (!cocok) return false;
  const [y, m, d] = [Number(cocok[1]), Number(cocok[2]), Number(cocok[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Bulan YYYY-MM dengan bulan 01–12. */
export function isBulanValid(nilai: unknown): nilai is string {
  return typeof nilai === 'string' && BULAN_RE.test(nilai);
}

/** Rupiah: bilangan bulat 1..UANG_MAKS. String angka ("15000") ditolak. */
export function isUangValid(nilai: unknown): nilai is number {
  return typeof nilai === 'number' && Number.isSafeInteger(nilai) && nilai >= 1 && nilai <= UANG_MAKS;
}

export function isKategori(nilai: unknown): nilai is Kategori {
  return typeof nilai === 'string' && (KATEGORI as readonly string[]).includes(nilai);
}

function bukanObjek(raw: unknown): boolean {
  return raw === null || typeof raw !== 'object' || Array.isArray(raw);
}

const PESAN = {
  body: 'Body harus berupa objek JSON.',
  kategori: `Kategori harus salah satu dari: ${KATEGORI.join(', ')}.`,
  uang: `harus bilangan bulat rupiah 1–${UANG_MAKS.toLocaleString('id-ID')}.`,
  tanggal: 'Tanggal harus tanggal yang ada, berformat YYYY-MM-DD.',
  bulan: 'Bulan harus berformat YYYY-MM dengan bulan 01–12.',
  catatan: `Catatan berupa teks, maksimal ${CATATAN_MAKS} karakter.`,
};

export interface PengeluaranInput {
  kategori: Kategori;
  jumlah: number;
  tanggal: string;
  catatan: string;
}

export function validatePengeluaran(raw: unknown): { value: PengeluaranInput; errors: FieldErrors } {
  const value = { kategori: 'lainnya', jumlah: 0, tanggal: '', catatan: '' } as PengeluaranInput;
  if (bukanObjek(raw)) return { value, errors: { body: PESAN.body } };
  const body = raw as Record<string, unknown>;
  const errors: FieldErrors = {};

  if (isKategori(body.kategori)) value.kategori = body.kategori;
  else errors.kategori = PESAN.kategori;

  if (isUangValid(body.jumlah)) value.jumlah = body.jumlah;
  else errors.jumlah = `Jumlah ${PESAN.uang}`;

  if (isTanggalValid(body.tanggal)) value.tanggal = body.tanggal;
  else errors.tanggal = PESAN.tanggal;

  if (body.catatan !== undefined) {
    if (typeof body.catatan === 'string' && body.catatan.trim().length <= CATATAN_MAKS) {
      value.catatan = body.catatan.trim();
    } else errors.catatan = PESAN.catatan;
  }
  return { value, errors };
}

export interface AnggaranInput {
  kategori: Kategori;
  bulan: string;
  batas: number;
}

export function validateAnggaran(raw: unknown): { value: AnggaranInput; errors: FieldErrors } {
  const value = { kategori: 'lainnya', bulan: '', batas: 0 } as AnggaranInput;
  if (bukanObjek(raw)) return { value, errors: { body: PESAN.body } };
  const body = raw as Record<string, unknown>;
  const errors: FieldErrors = {};

  if (isKategori(body.kategori)) value.kategori = body.kategori;
  else errors.kategori = PESAN.kategori;

  if (isBulanValid(body.bulan)) value.bulan = body.bulan;
  else errors.bulan = PESAN.bulan;

  if (isUangValid(body.batas)) value.batas = body.batas;
  else errors.batas = `Batas ${PESAN.uang}`;

  return { value, errors };
}

/** Pesan galat untuk ?bulan= yang salah, dipakai rute. */
export const PESAN_BULAN = PESAN.bulan;

/** Id dari URL: bilangan bulat positif, selain itu null. */
export function parseId(raw: string | undefined): number | null {
  if (raw === undefined || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
