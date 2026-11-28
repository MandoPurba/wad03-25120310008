import { Link } from 'react-router';
import { describeDueDate, formatDate, PRIORITIES } from '../todo.ts';
import type { Todo } from '../types.ts';

type TodoItemProps = {
  todo: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
};

// Di Tugas 3, TodoItem punya state isEditing dan draft untuk mengubah teks
// langsung di daftar. Sekarang mengubah kegiatan punya halaman sendiri
// (/kegiatan/:id/ubah) dengan formulir lengkap, jadi TodoItem tidak lagi
// butuh state: semua yang ditampilkan berasal dari props todo.
export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  const checkboxId = `todo-${todo.id}`;
  const isOverdue = !todo.done && todo.dueDate !== '' && describeDueDate(todo.dueDate).startsWith('terlambat');

  return (
    <li className={`todo-item${todo.done ? ' is-done' : ''}`}>
      <input
        id={checkboxId}
        className="todo-check"
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
      />
      <label className="sr-only" htmlFor={checkboxId}>
        Tandai selesai: {todo.text}
      </label>
      <div className="todo-body">
        <Link to={`/kegiatan/${todo.id}`} className="todo-text">
          {todo.text}
        </Link>
        <p className="todo-meta">
          <span className={`priority priority-${todo.priority}`}>{PRIORITIES[todo.priority]}</span>
          {todo.dueDate && (
            <span className={isOverdue ? 'is-overdue' : undefined}>
              Tenggat {formatDate(todo.dueDate, { withWeekday: false })}
              {!todo.done && ` · ${describeDueDate(todo.dueDate)}`}
            </span>
          )}
        </p>
      </div>
      <div className="todo-actions">
        <Link to={`/kegiatan/${todo.id}/ubah`} className="button" aria-label={`Ubah "${todo.text}"`}>
          Ubah
        </Link>
        <button
          type="button"
          className="button button-danger"
          onClick={() => onDelete(todo.id)}
          aria-label={`Hapus "${todo.text}"`}
        >
          Hapus
        </button>
      </div>
    </li>
  );
}
