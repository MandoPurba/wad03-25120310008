import type { ErrorRequestHandler, RequestHandler } from 'express';

/** Tidak ada rute yang cocok. */
export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
};

/** Penangan galat terakhir: JSON rusak -> 400, terlalu besar -> 413, selain itu 500 tanpa detail. */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const type = (err as { type?: string }).type;
  if (type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Body bukan JSON yang valid.' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ error: 'Body terlalu besar.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
};
