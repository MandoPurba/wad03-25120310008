import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

// Kerangka yang sama untuk semua halaman: header, navigasi, lalu isi rute
// aktif di <Outlet />.
export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  // Pindah rute tidak memuat ulang halaman, jadi fokus keyboard akan tetap
  // tertinggal di tautan yang barusan diklik. Fokus dipindah ke <main>
  // agar pengguna pembaca layar langsung berada di isi halaman baru.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#konten">
        Lompat ke konten utama
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            Kegiatanku
          </Link>
          <nav aria-label="Navigasi utama">
            <ul className="nav-list">
              <li>
                <NavLink to="/" end className="nav-link">
                  Kegiatan
                </NavLink>
              </li>
              <li>
                <NavLink to="/kegiatan/baru" className="nav-link">
                  Tambah kegiatan
                </NavLink>
              </li>
              <li>
                <NavLink to="/hari-libur" className="nav-link">
                  Hari libur
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="konten" ref={mainRef} className="app" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
