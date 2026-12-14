import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS todos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    description TEXT    NOT NULL DEFAULT '',
    priority    TEXT    NOT NULL DEFAULT 'sedang'
                CHECK (priority IN ('rendah', 'sedang', 'tinggi')),
    due_date    TEXT,
    done        INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    -- Pemilik kegiatan. Setiap kueri kegiatan selalu disaring dengan kolom ini.
    user_id     INTEGER REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'pengguna'
                  CHECK (role IN ('admin', 'pengguna')),
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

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
 * Basis data yang dibuat sebelum kegiatan punya pemilik belum memiliki kolom
 * user_id. Kolomnya ditambahkan; baris lama bernilai NULL sehingga tidak
 * terlihat oleh pengguna mana pun (lebih aman daripada diberikan ke seseorang).
 */
function migrate(db: DatabaseSync): void {
  // Tabel sessions lama (token acak, kolom token_hash) diganti tabel berbasis
  // jti. Sesi lama memang harus gugur: token lama bukan JWT.
  const sessionColumns = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name);
  if (sessionColumns.includes('token_hash')) {
    db.exec('DROP TABLE sessions');
    db.exec(SCHEMA);
  }

  const columns = db.prepare('PRAGMA table_info(todos)').all().map((c) => c.name);
  if (!columns.includes('user_id')) {
    db.exec('ALTER TABLE todos ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE CASCADE');
  }
  db.exec('CREATE INDEX IF NOT EXISTS todos_user_id ON todos (user_id)');
}

/**
 * Membuka basis data SQLite dan memastikan skemanya ada.
 * `':memory:'` dipakai oleh pengujian supaya setiap uji mulai dari kosong.
 */
export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  migrate(db);
  return db;
}
