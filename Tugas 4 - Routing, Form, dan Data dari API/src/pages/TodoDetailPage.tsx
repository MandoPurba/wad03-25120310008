import { Link, useNavigate, useParams } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle.ts';
import { describeDueDate, formatDate, PRIORITIES } from '../todo.ts';
import type { Todo } from '../types.ts';
import NotFoundPage from './NotFoundPage.tsx';

type TodoDetailPageProps = {
  todos: Todo[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
};

export default function TodoDetailPage({ todos, onToggle, onDelete }: TodoDetailPageProps) {
  // :id di rute "kegiatan/:id" dibaca dari URL, lalu dicari di todos milik App.
  const { id } = useParams();
  const navigate = useNavigate();
  const todo = todos.find((item) => item.id === id);

  usePageTitle(todo ? todo.text : 'Kegiatan tidak ditemukan');

  if (!todo) {
    return (
      <NotFoundPage
        title="Kegiatan tidak ditemukan"
        message="Kegiatan ini mungkin sudah dihapus, atau tautannya salah."
      />
    );
  }

  // Arrow function, bukan deklarasi function: deklarasi di-hoist sehingga
  // TypeScript tidak bisa memakai pengecekan `if (!todo)` di atas dan
  // menganggap todo mungkin undefined.
  const handleDelete = () => {
    onDelete(todo.id);
    // replace: halaman detail kegiatan yang sudah dihapus tidak perlu bisa
    // dikunjungi lagi lewat tombol Kembali di browser.
    navigate('/', { replace: true });
  };

  return (
    <article className="detail">
      <Link to="/" className="back-link">
        ← Kembali ke daftar
      </Link>
      <h1 className={`page-title${todo.done ? ' is-done' : ''}`}>{todo.text}</h1>
      <dl className="detail-facts">
        <div>
          <dt>Status</dt>
          <dd>{todo.done ? 'Selesai' : 'Belum selesai'}</dd>
        </div>
        <div>
          <dt>Prioritas</dt>
          <dd>{PRIORITIES[todo.priority]}</dd>
        </div>
        <div>
          <dt>Tenggat</dt>
          <dd>
            {todo.dueDate ? formatDate(todo.dueDate) : 'Tidak ada'}
            {todo.dueDate && !todo.done && (
              <span className="detail-sub">{describeDueDate(todo.dueDate)}</span>
            )}
          </dd>
        </div>
        {todo.createdAt && (
          <div>
            <dt>Dibuat</dt>
            <dd>
              {new Date(todo.createdAt).toLocaleString('id-ID', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </dd>
          </div>
        )}
      </dl>
      <h2 className="detail-heading">Deskripsi</h2>
      {todo.description ? (
        <p className="detail-description">{todo.description}</p>
      ) : (
        <p className="detail-empty">Tidak ada deskripsi.</p>
      )}
      <div className="detail-actions">
        <button type="button" className="button button-primary" onClick={() => onToggle(todo.id)}>
          {todo.done ? 'Tandai belum selesai' : 'Tandai selesai'}
        </button>
        <Link to={`/kegiatan/${todo.id}/ubah`} className="button">
          Ubah
        </Link>
        <button type="button" className="button button-danger" onClick={handleDelete}>
          Hapus
        </button>
      </div>
    </article>
  );
}
