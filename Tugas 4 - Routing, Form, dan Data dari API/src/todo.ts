// Pembuatan kegiatan baru, normalisasi data tersimpan, dan fungsi bantu
// tanggal.
import type { Priority, Todo, TodoFields } from './types.ts';

export const PRIORITIES: Record<Priority, string> = {
  rendah: 'Rendah',
  sedang: 'Sedang',
  tinggi: 'Tinggi',
};

export function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && Object.hasOwn(PRIORITIES, value);
}

// Formulir cepat di halaman daftar hanya mengirim judul; kolom lain diisi
// nilai bawaan.
export function createTodo(fields: Pick<TodoFields, 'text'> & Partial<TodoFields>): Todo {
  return {
    id: crypto.randomUUID(),
    done: false,
    description: '',
    dueDate: '',
    priority: 'sedang',
    createdAt: new Date().toISOString(),
    ...fields,
  };
}

// Data dari localStorage dilengkapi dulu sebelum dipakai. Kegiatan dari
// Tugas 3 hanya punya id/text/done, jadi kolom barunya diisi nilai bawaan.
// Mengembalikan null jika bentuknya tidak bisa dipakai sama sekali.
export function normalizeTodos(value: unknown): Todo[] | null {
  if (!Array.isArray(value)) return null;
  const todos: Todo[] = [];
  for (const item of value as Array<Partial<Record<keyof Todo, unknown>> | null>) {
    if (
      typeof item?.id !== 'string' ||
      typeof item.text !== 'string' ||
      typeof item.done !== 'boolean'
    ) {
      return null;
    }
    todos.push({
      id: item.id,
      text: item.text,
      done: item.done,
      description: typeof item.description === 'string' ? item.description : '',
      dueDate: isIsoDate(item.dueDate) ? item.dueDate : '',
      priority: isPriority(item.priority) ? item.priority : 'sedang',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    });
  }
  return todos;
}

function pad(number: number): string {
  return String(number).padStart(2, '0');
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Tanggal hari ini menurut jam perangkat, bukan UTC. toISOString() memakai
// UTC, sehingga antara pukul 00.00 dan 07.00 WIB hasilnya masih tanggal
// kemarin.
export function todayIso(): string {
  return toIso(new Date());
}

// Mengubah "YYYY-MM-DD" menjadi Date pada tengah malam waktu lokal.
// new Date("2026-12-25") justru dibaca sebagai UTC.
function parseIsoDate(iso: string): Date {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // Menolak tanggal yang "digulirkan" oleh Date, misalnya 2026-02-30.
  return toIso(parseIsoDate(value)) === value;
}

export function formatDate(iso: string, { withWeekday = true } = {}): string {
  return parseIsoDate(iso).toLocaleDateString('id-ID', {
    weekday: withWeekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Selisih hari dari hari ini ke tanggal iso: negatif berarti sudah lewat.
export function daysFromToday(iso: string): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((parseIsoDate(iso).getTime() - parseIsoDate(todayIso()).getTime()) / MS_PER_DAY);
}

export function describeDueDate(iso: string): string {
  const days = daysFromToday(iso);
  if (days === 0) return 'hari ini';
  if (days === 1) return 'besok';
  if (days > 1) return `${days} hari lagi`;
  return `terlambat ${-days} hari`;
}
