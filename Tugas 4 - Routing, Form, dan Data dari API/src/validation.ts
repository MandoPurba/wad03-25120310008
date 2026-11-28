import { isIsoDate, isPriority, todayIso } from './todo.ts';

export const LIMITS = {
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 500,
} as const;

// Nilai mentah dari formulir. priority masih string biasa karena datang
// dari atribut value radio; baru dipersempit menjadi Priority setelah lolos
// validasi.
export type TodoFormValues = {
  text: string;
  description: string;
  dueDate: string;
  priority: string;
};

export type TodoFormErrors = Partial<Record<keyof TodoFormValues, string>>;

// Setiap fungsi mengembalikan pesan galat, atau '' jika isiannya benar.
// Pesannya menyebut aturan yang dilanggar dan, bila relevan, kondisi
// sekarang, supaya pengguna tahu persis apa yang harus diubah.

export function validateTitle(value: string): string {
  const length = value.trim().length;
  if (length === 0) return 'Judul wajib diisi.';
  if (length < LIMITS.titleMin) {
    return `Judul minimal ${LIMITS.titleMin} karakter (sekarang ${length}).`;
  }
  if (length > LIMITS.titleMax) {
    return `Judul maksimal ${LIMITS.titleMax} karakter (sekarang ${length}).`;
  }
  return '';
}

export function validateDescription(value: string): string {
  const length = value.trim().length;
  if (length > LIMITS.descriptionMax) {
    return `Deskripsi maksimal ${LIMITS.descriptionMax} karakter (sekarang ${length}).`;
  }
  return '';
}

// originalDueDate: saat mengubah kegiatan lama yang tenggatnya sudah lewat,
// tenggat itu boleh dibiarkan apa adanya. Kalau tidak, kegiatan yang
// terlambat tidak akan bisa diubah sama sekali.
export function validateDueDate(value: string, originalDueDate = ''): string {
  if (value === '') return '';
  if (!isIsoDate(value)) return 'Tanggal tidak valid.';
  if (value < todayIso() && value !== originalDueDate) {
    return 'Tenggat tidak boleh sebelum hari ini.';
  }
  return '';
}

export function validatePriority(value: string): string {
  return isPriority(value) ? '' : 'Pilih salah satu prioritas.';
}

// Hanya kolom yang bermasalah yang muncul di objek hasil.
export function validateTodo(
  values: TodoFormValues,
  { originalDueDate = '' } = {},
): TodoFormErrors {
  const errors: TodoFormErrors = {};
  const checks: Array<[keyof TodoFormValues, string]> = [
    ['text', validateTitle(values.text)],
    ['description', validateDescription(values.description)],
    ['dueDate', validateDueDate(values.dueDate, originalDueDate)],
    ['priority', validatePriority(values.priority)],
  ];
  for (const [field, message] of checks) {
    if (message) errors[field] = message;
  }
  return errors;
}
