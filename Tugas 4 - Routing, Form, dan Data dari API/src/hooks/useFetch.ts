import { useCallback, useEffect, useState } from 'react';

export type FetchError =
  | { kind: 'network' }
  | { kind: 'timeout' }
  | { kind: 'http'; status: number }
  | { kind: 'invalid-data' };

// Tiga keadaan yang saling eksklusif. Dengan union seperti ini, TypeScript
// tidak mengizinkan membaca data saat status masih 'loading' atau 'error'.
export type FetchState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: FetchError };

const TIMEOUT_MS = 10_000;

// Mengambil JSON dari url, lalu memeriksanya dengan parse.
//
// parse harus stabil (didefinisikan di luar komponen), karena ia ikut
// menjadi dependensi efek. Fungsi yang dibuat ulang setiap render akan
// memicu fetch tanpa henti.
export function useFetch<T>(url: string, parse: (body: unknown) => T | null) {
  const [attempt, setAttempt] = useState(0);
  // Hasil disimpan bersama kunci permintaan yang menghasilkannya. Kalau url
  // atau attempt berubah, hasil lama otomatis dianggap 'loading' tanpa perlu
  // setState di awal efek, dan data tahun sebelumnya tidak sempat tampil
  // di bawah judul tahun yang baru.
  const key = `${attempt}:${url}`;
  const [result, setResult] = useState<{ key: string; state: FetchState<T> } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]);
    const finish = (state: FetchState<T>) => {
      // Permintaan yang sudah dibatalkan (komponen di-unmount atau url
      // berganti) tidak boleh menimpa hasil permintaan yang lebih baru.
      if (!controller.signal.aborted) setResult({ key, state });
    };

    async function load() {
      let response: Response;
      try {
        response = await fetch(url, { signal });
      } catch (error) {
        const isTimeout = error instanceof DOMException && error.name === 'TimeoutError';
        finish({ status: 'error', error: { kind: isTimeout ? 'timeout' : 'network' } });
        return;
      }

      if (!response.ok) {
        finish({ status: 'error', error: { kind: 'http', status: response.status } });
        return;
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        finish({ status: 'error', error: { kind: 'invalid-data' } });
        return;
      }

      const data = parse(body);
      finish(data === null ? { status: 'error', error: { kind: 'invalid-data' } } : { status: 'success', data });
    }

    load();
    return () => controller.abort();
  }, [key, url, parse]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const state: FetchState<T> = result?.key === key ? result.state : { status: 'loading' };
  return { ...state, retry };
}
