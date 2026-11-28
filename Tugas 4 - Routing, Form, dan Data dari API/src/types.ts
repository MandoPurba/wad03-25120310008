export type Priority = 'rendah' | 'sedang' | 'tinggi';

export type Todo = {
  id: string;
  text: string;
  done: boolean;
  description: string;
  // "YYYY-MM-DD", sama dengan nilai <input type="date">; '' jika tidak ada.
  dueDate: string;
  priority: Priority;
  // ISO 8601 lengkap dengan jam; '' untuk kegiatan lama dari Tugas 3.
  createdAt: string;
};

// Kolom yang bisa diisi pengguna lewat formulir.
export type TodoFields = Pick<Todo, 'text' | 'description' | 'dueDate' | 'priority'>;

export type FilterKey = 'semua' | 'aktif' | 'selesai';
