import { useNavigate, useParams, useSearchParams } from 'react-router';
import TodoEditor from '../components/TodoEditor.tsx';
import { usePageTitle } from '../hooks/usePageTitle.ts';
import { isIsoDate } from '../todo.ts';
import type { Todo, TodoFields } from '../types.ts';
import type { TodoFormValues } from '../validation.ts';
import NotFoundPage from './NotFoundPage.tsx';

type TodoFormPageProps = {
  todos: Todo[];
  onCreate: (fields: TodoFields) => string;
  onUpdate: (id: string, fields: TodoFields) => void;
};

const EMPTY_VALUES: TodoFormValues = {
  text: '',
  description: '',
  dueDate: '',
  priority: 'sedang',
};

// Satu halaman untuk dua rute:
// - /kegiatan/baru      → tidak ada :id, formulir kosong (atau diisi dari
//                          ?judul=&tenggat=, misalnya dari halaman Hari Libur)
// - /kegiatan/:id/ubah  → formulir diisi data kegiatan yang ada
export default function TodoFormPage({ todos, onCreate, onUpdate }: TodoFormPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEdit = id !== undefined;
  const existing = isEdit ? todos.find((todo) => todo.id === id) : undefined;
  const prefillDate = searchParams.get('tenggat');

  usePageTitle(
    isEdit ? (existing ? `Ubah: ${existing.text}` : 'Kegiatan tidak ditemukan') : 'Tambah kegiatan',
  );

  if (isEdit && !existing) {
    return (
      <NotFoundPage
        title="Kegiatan tidak ditemukan"
        message="Kegiatan yang ingin diubah mungkin sudah dihapus, atau tautannya salah."
      />
    );
  }

  const initialValues: TodoFormValues = existing
    ? {
        text: existing.text,
        description: existing.description,
        dueDate: existing.dueDate,
        priority: existing.priority,
      }
    : {
        ...EMPTY_VALUES,
        // Isian dari URL tetap melewati validasi yang sama saat disimpan.
        text: searchParams.get('judul') ?? '',
        dueDate: isIsoDate(prefillDate) ? prefillDate : '',
      };

  function handleSubmit(fields: TodoFields) {
    // replace: setelah disimpan, tombol Kembali di browser tidak membuka
    // formulir yang sama lagi, melainkan halaman sebelum formulir.
    if (existing) {
      onUpdate(existing.id, fields);
      navigate(`/kegiatan/${existing.id}`, { replace: true });
    } else {
      const newId = onCreate(fields);
      navigate(`/kegiatan/${newId}`, { replace: true });
    }
  }

  function handleCancel() {
    navigate(existing ? `/kegiatan/${existing.id}` : '/');
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{existing ? 'Ubah kegiatan' : 'Tambah kegiatan'}</h1>
      </div>
      <TodoEditor
        // key: kalau pengguna pindah dari formulir ubah satu kegiatan ke
        // kegiatan lain, React memasang TodoEditor baru sehingga state
        // values ikut diisi ulang, bukan membawa isian kegiatan sebelumnya.
        key={id ?? 'baru'}
        initialValues={initialValues}
        originalDueDate={existing?.dueDate ?? ''}
        submitLabel={existing ? 'Simpan perubahan' : 'Tambah kegiatan'}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
    </>
  );
}
