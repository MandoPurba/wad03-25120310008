import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { TodoRow } from '../types.ts';
import { todoToJson } from '../utils/serializers.ts';
import { parseId, validateTodo } from '../validators/todo.ts';

/**
 * Router kegiatan. Dipasang setelah authenticate, jadi req.user selalu ada.
 * Semua kueri disaring dengan user_id: kegiatan milik orang lain dijawab 404,
 * bukan 403, supaya keberadaan id milik orang lain tidak ikut terbocorkan.
 */
export function todosRouter(db: DatabaseSync): Router {
  const router = Router();

  const findById = (id: number | bigint, userId: number) =>
    db.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(id, userId) as
      | TodoRow
      | undefined;

  router.get('/', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY id')
      .all(req.user!.id) as unknown as TodoRow[];
    res.json(rows.map(todoToJson));
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const row = id ? findById(id, req.user!.id) : undefined;
    if (!row) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    res.json(todoToJson(row));
  });

  router.post('/', (req, res) => {
    const { value, errors } = validateTodo(req.body ?? {}, { partial: false });
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO todos (user_id, title, description, priority, due_date, done)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        req.user!.id,
        // validate() tanpa partial menjamin title ada bila tidak ada galat.
        value.title!,
        value.description ?? '',
        value.priority ?? 'sedang',
        value.dueDate ?? null,
        value.done ? 1 : 0,
      );
    res
      .status(201)
      .location(`/api/todos/${lastInsertRowid}`)
      .json(todoToJson(findById(lastInsertRowid, req.user!.id)!));
  });

  router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const row = id ? findById(id, req.user!.id) : undefined;
    if (!id || !row) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });

    const { value, errors } = validateTodo(req.body ?? {}, { partial: true });
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Data tidak valid.', details: errors });
    }
    const next = {
      title: value.title ?? row.title,
      description: value.description ?? row.description,
      priority: value.priority ?? row.priority,
      due_date: 'dueDate' in value ? (value.dueDate ?? null) : row.due_date,
      done: 'done' in value ? (value.done ? 1 : 0) : row.done,
    };
    db.prepare(
      `UPDATE todos SET title = ?, description = ?, priority = ?, due_date = ?, done = ?
       WHERE id = ? AND user_id = ?`,
    ).run(next.title, next.description, next.priority, next.due_date, next.done, id, req.user!.id);
    res.json(todoToJson(findById(id, req.user!.id)!));
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const { changes } = id
      ? db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, req.user!.id)
      : { changes: 0 };
    if (!changes) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    res.status(204).end();
  });

  return router;
}
