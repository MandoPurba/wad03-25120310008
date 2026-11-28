// Satu sumber untuk ketiga filter: label tombol, aturan penyaringan, dan
// pesan saat hasilnya kosong. App dan FilterBar sama-sama membaca dari sini.
import type { FilterKey, Todo } from './types.ts';

type FilterDefinition = {
  label: string;
  test: (todo: Todo) => boolean;
  emptyMessage: string;
};

// Record<FilterKey, ...> membuat TypeScript menolak jika salah satu dari
// ketiga filter lupa didefinisikan, atau ada kunci yang salah ketik.
export const FILTERS: Record<FilterKey, FilterDefinition> = {
  semua: {
    label: 'Semua',
    test: () => true,
    emptyMessage: 'Belum ada kegiatan. Tambahkan lewat formulir di atas.',
  },
  aktif: {
    label: 'Aktif',
    test: (todo) => !todo.done,
    emptyMessage: 'Tidak ada kegiatan yang belum selesai.',
  },
  selesai: {
    label: 'Selesai',
    test: (todo) => todo.done,
    emptyMessage: 'Belum ada kegiatan yang selesai.',
  },
};

export function isFilterKey(value: string | null): value is FilterKey {
  return value !== null && Object.hasOwn(FILTERS, value);
}
