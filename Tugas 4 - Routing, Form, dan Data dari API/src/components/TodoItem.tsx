import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import type { Todo } from '../types.ts';

type TodoItemProps = {
  todo: Todo;
  onToggle: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
};

// State lokal:
// - isEditing: apakah item sedang dalam mode ubah
// - draft: teks sementara selama diubah; baru dikirim ke App saat disimpan,
//   jadi menekan Batal tidak mengubah data apa pun
export default function TodoItem({ todo, onToggle, onUpdate, onDelete }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(todo.text);
  const inputRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // Fokus pindah ke kolom ubah saat mode ubah dibuka, dan kembali ke tombol
  // Ubah saat ditutup, supaya pengguna keyboard tidak kehilangan posisi.
  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
    } else if (wasEditing.current) {
      editButtonRef.current?.focus();
    }
    wasEditing.current = isEditing;
  }, [isEditing]);

  function startEditing() {
    setDraft(todo.text);
    setIsEditing(true);
  }

  function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onUpdate(todo.id, trimmed);
    setIsEditing(false);
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') setIsEditing(false);
  }

  const checkboxId = `todo-${todo.id}`;
  const editInputId = `edit-${todo.id}`;

  if (isEditing) {
    return (
      <li className="todo-item is-editing">
        <form className="todo-edit" onSubmit={handleEditSubmit}>
          <label className="sr-only" htmlFor={editInputId}>
            Ubah kegiatan "{todo.text}"
          </label>
          <input
            id={editInputId}
            ref={inputRef}
            className="text-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleEditKeyDown}
            maxLength={120}
            autoComplete="off"
          />
          <div className="todo-actions">
            <button type="submit" className="button button-primary" disabled={!draft.trim()}>
              Simpan
            </button>
            <button type="button" className="button" onClick={() => setIsEditing(false)}>
              Batal
            </button>
          </div>
        </form>
      </li>
    );
  }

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
      <Link to={`/kegiatan/${todo.id}`} className="todo-text">
        {todo.text}
      </Link>
      <div className="todo-actions">
        <button
          ref={editButtonRef}
          type="button"
          className="button"
          onClick={startEditing}
          aria-label={`Ubah "${todo.text}"`}
        >
          Ubah
        </button>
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
