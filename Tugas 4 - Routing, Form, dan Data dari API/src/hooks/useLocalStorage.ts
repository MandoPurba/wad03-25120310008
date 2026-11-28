import { useEffect, useState } from 'react';

// Seperti useState, tetapi nilai awalnya dibaca dari localStorage dan setiap
// perubahan ditulis kembali ke sana.
//
// parse menerima hasil JSON.parse (bertipe unknown) dan mengembalikan nilai
// bertipe T, atau null jika datanya tidak bisa dipakai (misalnya diubah
// manual lewat DevTools). Dengan begitu aplikasi tidak crash dan kembali ke
// initialValue. parse juga boleh melengkapi data lama, misalnya kegiatan
// dari Tugas 3 yang belum punya kolom tenggat dan prioritas.
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  parse: (value: unknown) => T | null,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved === null) return initialValue;
      return parse(JSON.parse(saved)) ?? initialValue;
    } catch {
      // JSON rusak, atau localStorage diblokir browser.
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Kuota penuh atau penyimpanan diblokir: aplikasi tetap jalan,
      // hanya datanya tidak bertahan setelah halaman dimuat ulang.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
