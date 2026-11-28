import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFoundPage({
  title = 'Halaman tidak ditemukan',
  message = 'Alamat yang Anda buka tidak ada di aplikasi ini.',
}) {
  usePageTitle(title);

  return (
    <section className="not-found">
      <h1 className="page-title">{title}</h1>
      <p>{message}</p>
      <Link to="/" className="button button-primary">
        Kembali ke daftar kegiatan
      </Link>
    </section>
  );
}
