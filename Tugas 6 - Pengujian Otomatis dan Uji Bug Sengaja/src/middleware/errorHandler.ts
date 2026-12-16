import type { ErrorRequestHandler, RequestHandler } from 'express';

/** Menjawab 404 untuk rute yang tidak ada. */
export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
};

/** Mengubah galat menjadi 400, 413, atau 500 dalam bentuk JSON. */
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
