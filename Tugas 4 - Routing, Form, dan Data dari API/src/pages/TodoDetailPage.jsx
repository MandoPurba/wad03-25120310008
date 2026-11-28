import { Link, useNavigate, useParams } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function TodoDetailPage({ todos, onToggle, onDelete }) {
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

  function handleDelete() {
    onDelete(todo.id);
    // replace: halaman detail kegiatan yang sudah dihapus tidak perlu bisa
    // dikunjungi lagi lewat tombol Kembali di browser.
    navigate('/', { replace: true });
  }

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
      </dl>
      <div className="detail-actions">
        <button type="button" className="button button-primary" onClick={() => onToggle(todo.id)}>
          {todo.done ? 'Tandai belum selesai' : 'Tandai selesai'}
        </button>
        <button type="button" className="button button-danger" onClick={handleDelete}>
          Hapus
        </button>
      </div>
    </article>
  );
}
