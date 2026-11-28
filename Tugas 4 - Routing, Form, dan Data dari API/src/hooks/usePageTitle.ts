import { useEffect } from 'react';

// Judul tab ikut berganti di setiap halaman, supaya riwayat browser dan
// pembaca layar menyebut halaman yang benar setelah pindah rute.
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Kegiatanku`;
  }, [title]);
}
