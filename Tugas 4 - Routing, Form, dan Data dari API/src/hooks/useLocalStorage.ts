import { useEffect, useState } from 'react';

// Seperti useState, tetapi nilai awalnya dibaca dari localStorage dan setiap
// perubahan ditulis kembali ke sana.
//
// isValid dipakai untuk menolak data tersimpan yang bentuknya tidak sesuai
// (misalnya diubah manual lewat DevTools), supaya aplikasi tidak crash dan
// kembali ke initialValue. Hasil JSON.parse bertipe unknown, jadi hanya
// isValid (sebuah type guard) yang boleh menyatakan bahwa isinya bertipe T.
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved === null) return initialValue;
      const parsed: unknown = JSON.parse(saved);
      return isValid(parsed) ? parsed : initialValue;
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
