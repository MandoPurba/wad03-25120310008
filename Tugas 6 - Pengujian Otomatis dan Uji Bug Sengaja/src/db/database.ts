import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { KATEGORI } from '../types.ts';

const DAFTAR_KATEGORI = KATEGORI.map((k) => `'${k}'`).join(', ');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'pengguna'
                  CHECK (role IN ('admin', 'pengguna')),
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  -- Batas belanja satu kategori untuk satu bulan. Satu baris per
  -- (pengguna, kategori, bulan); menyimpan ulang berarti mengganti batasnya.
  CREATE TABLE IF NOT EXISTS anggaran (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kategori   TEXT    NOT NULL CHECK (kategori IN (${DAFTAR_KATEGORI})),
    bulan      TEXT    NOT NULL,
    batas      INTEGER NOT NULL CHECK (batas > 0),
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, kategori, bulan)
  );

  CREATE TABLE IF NOT EXISTS pengeluaran (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kategori   TEXT    NOT NULL CHECK (kategori IN (${DAFTAR_KATEGORI})),
    jumlah     INTEGER NOT NULL CHECK (jumlah > 0),
    tanggal    TEXT    NOT NULL,
    catatan    TEXT    NOT NULL DEFAULT '',
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS pengeluaran_user_tanggal ON pengeluaran (user_id, tanggal);

  -- Satu baris per JWT yang masih berlaku, dicatat lewat klaim jti-nya.
  -- JWT sendiri tidak bisa ditarik kembali; baris ini yang membuat keluar
  -- dan pencabutan sesi (misalnya saat sandi admin diganti) tetap bekerja.
  -- Token-nya sendiri tidak disimpan.
  CREATE TABLE IF NOT EXISTS sessions (
    jti        TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions (user_id);
`;

/**
 * Membuka basis data SQLite dan memastikan skemanya ada.
 * `':memory:'` dipakai oleh pengujian supaya setiap uji mulai dari kosong.
 */
export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}
