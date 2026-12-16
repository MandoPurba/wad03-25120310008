// Baris SQLite -> objek JSON yang dikirim ke klien. Kolom yang tidak boleh
// keluar (misalnya password_hash) memang tidak pernah disalin.
import type { PublicUser, TodoRow, UserRow } from '../types.ts';

export function userToJson(row: UserRow): PublicUser {
  return { id: row.id, username: row.username, role: row.role, createdAt: row.created_at };
}

export function todoToJson(row: TodoRow) {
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
