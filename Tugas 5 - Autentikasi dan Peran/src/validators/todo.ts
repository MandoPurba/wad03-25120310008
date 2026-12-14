import type { FieldErrors, Priority } from '../types.ts';

const PRIORITIES: readonly Priority[] = ['rendah', 'sedang', 'tinggi'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface TodoInput {
  title?: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
  done?: boolean;
}

/**
 * Memeriksa isi body kegiatan. `partial` dipakai PATCH: kolom yang tidak
 * dikirim tidak diperiksa dan tidak diubah.
 */
export function validateTodo(
  raw: unknown,
  { partial }: { partial: boolean },
): { value: TodoInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value: TodoInput = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value, errors: { body: 'Body harus berupa objek JSON.' } };
  }
  const body = raw as Record<string, unknown>;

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
    if (!PRIORITIES.includes(body.priority as Priority)) {
      errors.priority = `Prioritas harus salah satu dari: ${PRIORITIES.join(', ')}.`;
    } else value.priority = body.priority as Priority;
  }
  if ('dueDate' in body) {
    const ok =
      body.dueDate === null ||
      (typeof body.dueDate === 'string' &&
        DATE_RE.test(body.dueDate) &&
        !Number.isNaN(Date.parse(body.dueDate)));
    if (!ok) errors.dueDate = 'Tenggat berformat YYYY-MM-DD atau null.';
    else value.dueDate = body.dueDate as string | null;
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

/** Id dari URL: bilangan bulat positif, selain itu null. */
export function parseId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
