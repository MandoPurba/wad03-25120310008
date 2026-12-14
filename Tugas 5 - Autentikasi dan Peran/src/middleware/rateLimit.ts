import type { Response } from 'express';

export interface Limiter {
  retryAfter(key: string, now?: number): number;
  hit(key: string, now?: number): void;
  reset(key: string): void;
}

/**
 * Pembatas sederhana dengan jendela tetap, disimpan di memori proses.
 *
 * Keterbatasan yang disadari: hitungan hilang saat server dinyalakan ulang
 * dan tidak dibagi antarproses. Untuk satu proses Node (tugas ini) cukup;
 * untuk beberapa instans, simpan hitungannya di Redis atau basis data.
 */
export function createLimiter({ limit, windowMs }: { limit: number; windowMs: number }): Limiter {
  const hits = new Map<string, { count: number; resetAt: number }>();

  function current(key: string, now: number) {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) return null;
    return entry;
  }

  // Membuang entri kedaluwarsa supaya Map tidak tumbuh tanpa batas.
  function prune(now: number) {
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }

  return {
    /** Sisa detik sampai boleh mencoba lagi, atau 0 bila belum melewati batas. */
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

/** Mengirim 429 dengan header Retry-After (detik) dan pesan dalam menit. */
export function tooManyRequests(res: Response, seconds: number, what: string): Response {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return res
    .status(429)
    .set('Retry-After', String(seconds))
    .json({ error: `Terlalu banyak percobaan ${what}. Coba lagi dalam ${minutes} menit.` });
}
