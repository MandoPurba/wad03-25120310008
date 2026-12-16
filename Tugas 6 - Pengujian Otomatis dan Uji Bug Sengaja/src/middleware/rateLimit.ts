import type { Response } from 'express';

export interface Limiter {
  /** Sisa detik sampai kunci boleh mencoba lagi, 0 bila belum tertahan. */
  retryAfter(key: string, now?: number): number;
  /** Mencatat satu percobaan untuk kunci. */
  hit(key: string, now?: number): void;
  /** Menghapus hitungan kunci. */
  reset(key: string): void;
}

/** Membuat pembatas jumlah percobaan per kunci dalam jendela waktu. */
export function createLimiter({ limit, windowMs }: { limit: number; windowMs: number }): Limiter {
  const hits = new Map<string, { count: number; resetAt: number }>();

  /** Mengambil hitungan kunci yang jendelanya masih berlaku. */
  function current(key: string, now: number) {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) return null;
    return entry;
  }

  /** Membuang hitungan yang jendelanya sudah lewat. */
  function prune(now: number) {
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }

  return {
    retryAfter(key, now = Date.now()) {
      const entry = current(key, now);
      return entry && entry.count >= limit ? Math.ceil((entry.resetAt - now) / 1000) : 0;
    },
    hit(key, now = Date.now()) {
      if (hits.size > 10_000) prune(now);
      const entry = current(key, now);
      if (entry) entry.count += 1;
      else hits.set(key, { count: 1, resetAt: now + windowMs });
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

/** Menjawab 429 dengan header Retry-After. */
export function tooManyRequests(res: Response, seconds: number, what: string): Response {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return res
    .status(429)
    .set('Retry-After', String(seconds))
    .json({ error: `Terlalu banyak percobaan ${what}. Coba lagi dalam ${minutes} menit.` });
}
