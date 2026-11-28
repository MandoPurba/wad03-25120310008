import { isIsoDate } from '../todo.ts';

// api-harilibur: data hari libur nasional dan peringatan di Indonesia,
// gratis, tanpa kunci, dan mengirim Access-Control-Allow-Origin: * sehingga
// bisa dipanggil langsung dari browser.
// https://api-harilibur.netlify.app/api?year=2026
//
// Bentuk respons (diperiksa langsung pada November 2026):
//   [{ "holiday_date": "2026-01-1", "holiday_name": "Tahun Baru Masehi",
//      "is_national_holiday": true }, ...]
//
// Tiga keanehan yang ditangani di sini:
// 1. Tanggal tidak selalu dua digit: "2026-01-1", bukan "2026-01-01".
//    Kalau dipakai mentah, perbandingan string dan <input type="date">
//    akan salah.
// 2. Urutannya acak, jadi harus diurutkan sendiri.
// 3. Tahun yang tidak ada datanya (misalnya 2027 saat ini) tidak
//    menghasilkan galat HTTP, melainkan 200 dengan array kosong.

export type Holiday = {
  date: string;
  name: string;
  // true = libur nasional; false = peringatan/hari raya daerah tanpa libur.
  isNational: boolean;
};

export function holidaysUrl(year: number): string {
  return `https://api-harilibur.netlify.app/api?year=${year}`;
}

// "2026-1-5" atau "2026-01-5" → "2026-01-05"; null jika bukan tanggal valid.
function normalizeDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return null;
  const [, year, month = '', day = ''] = match;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : null;
}

type RawHoliday = {
  holiday_date?: unknown;
  holiday_name?: unknown;
  is_national_holiday?: unknown;
};

// Respons API diperlakukan sebagai data yang belum tentu benar: setiap
// butir diperiksa dulu, dan seluruh respons ditolak (null) jika bentuknya
// tidak sesuai, daripada aplikasi crash di tengah render.
export function parseHolidays(body: unknown): Holiday[] | null {
  if (!Array.isArray(body)) return null;
  const holidays: Holiday[] = [];
  for (const item of body as Array<RawHoliday | null>) {
    const date = normalizeDate(item?.holiday_date);
    if (
      date === null ||
      typeof item?.holiday_name !== 'string' ||
      typeof item.is_national_holiday !== 'boolean'
    ) {
      return null;
    }
    holidays.push({ date, name: item.holiday_name, isNational: item.is_national_holiday });
  }
  return holidays.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}
