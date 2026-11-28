// Satu sumber untuk ketiga filter: label tombol, aturan penyaringan, dan
// pesan saat hasilnya kosong. App dan FilterBar sama-sama membaca dari sini.
export const FILTERS = {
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
