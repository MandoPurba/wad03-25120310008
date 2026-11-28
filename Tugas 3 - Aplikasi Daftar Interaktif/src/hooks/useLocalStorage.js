import { useEffect, useState } from 'react';

// Seperti useState, tetapi nilai awalnya dibaca dari localStorage dan setiap
// perubahan ditulis kembali ke sana.
//
// isValid dipakai untuk menolak data tersimpan yang bentuknya tidak sesuai
// (misalnya diubah manual lewat DevTools), supaya aplikasi tidak crash dan
// kembali ke initialValue.
export function useLocalStorage(key, initialValue, isValid = () => true) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved === null) return initialValue;
      const parsed = JSON.parse(saved);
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

  return [value, setValue];
}
