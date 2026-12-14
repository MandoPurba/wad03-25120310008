import { Router } from 'express';

const PRIORITIES = ['rendah', 'sedang', 'tinggi'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Baris SQLite -> objek JSON yang dikirim ke klien. */
function toJson(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.due_date,
    done: row.done === 1,
    createdAt: row.created_at,
  };
}

/**
 * Memeriksa isi body. `partial` dipakai PATCH: kolom yang tidak dikirim
 * tidak diperiksa dan tidak diubah.
 * Mengembalikan { value, errors }.
 */
function validate(body, { partial }) {
  const errors = {};
  const value = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { value, errors: { body: 'Body harus berupa objek JSON.' } };
  }

  if (!partial || 'title' in body) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 120) {
      errors.title = 'Judul wajib diisi, 3–120 karakter.';
    } else value.title = title;
  }
  if ('description' in body) {
    if (typeof body.description !== 'string' || body.description.length > 500) {
      errors.description = 'Deskripsi berupa teks, maksimal 500 karakter.';
    } else value.description = body.description.trim();
  }
  if ('priority' in body) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.priority = `Prioritas harus salah satu dari: ${PRIORITIES.join(', ')}.`;
    } else value.priority = body.priority;
  }
  if ('dueDate' in body) {
    const ok =
      body.dueDate === null ||
      (typeof body.dueDate === 'string' &&
        DATE_RE.test(body.dueDate) &&
        !Number.isNaN(Date.parse(body.dueDate)));
    if (!ok) errors.dueDate = 'Tenggat berformat YYYY-MM-DD atau null.';
    else value.dueDate = body.dueDate;
  }
  if ('done' in body) {
    if (typeof body.done !== 'boolean') errors.done = 'done harus true atau false.';
    else value.done = body.done;
  }
  if (partial && Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
    errors.body = 'Tidak ada kolom yang diubah.';
  }
  return { value, errors };
}

function parseId(raw) {
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/**
 * Router kegiatan. Dipasang setelah requireAuth, jadi req.user selalu ada.
 * Semua kueri disaring dengan user_id: kegiatan milik orang lain dijawab 404,
 * bukan 403, supaya keberadaan id milik orang lain tidak ikut terbocorkan.
 */
export function todosRouter(db) {
  const router = Router();

  const findById = db.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?');

  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY id').all(req.user.id);
    res.json(rows.map(toJson));
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const row = id && findById.get(id, req.user.id);
    if (!row) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    res.json(toJson(row));
  });

  router.post('/', (req, res) => {
    const { value, errors } = validate(req.body ?? {}, { partial: false });
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO todos (user_id, title, description, priority, due_date, done)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        req.user.id,
        value.title,
        value.description ?? '',
        value.priority ?? 'sedang',
        value.dueDate ?? null,
        value.done ? 1 : 0,
      );
    res
      .status(201)
      .location(`/api/todos/${lastInsertRowid}`)
      .json(toJson(findById.get(lastInsertRowid, req.user.id)));
  });

  router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const row = id && findById.get(id, req.user.id);
    if (!row) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });

    const { value, errors } = validate(req.body ?? {}, { partial: true });
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const next = {
      title: value.title ?? row.title,
      description: value.description ?? row.description,
      priority: value.priority ?? row.priority,
      due_date: 'dueDate' in value ? value.dueDate : row.due_date,
      done: 'done' in value ? (value.done ? 1 : 0) : row.done,
    };
    db.prepare(
      `UPDATE todos SET title = ?, description = ?, priority = ?, due_date = ?, done = ?
       WHERE id = ? AND user_id = ?`,
    ).run(next.title, next.description, next.priority, next.due_date, next.done, id, req.user.id);
    res.json(toJson(findById.get(id, req.user.id)));
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const { changes } = id
      ? db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, req.user.id)
      : { changes: 0 };
    if (!changes) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    res.status(204).end();
  });

  return router;
}
