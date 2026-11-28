import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { TodoFields } from '../types.ts';
import { validateTitle } from '../validation.ts';

type TodoFormProps = {
  onAdd: (fields: Pick<TodoFields, 'text'>) => void;
};

// Formulir cepat: hanya judul. Aturannya sama persis dengan kolom Judul di
// formulir lengkap karena memakai validateTitle yang sama.
//
// State lokal: text (isi kolom) dan error (pesan galat yang sedang tampil).
export default function TodoForm({ onAdd }: TodoFormProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { value } = event.target;
    setText(value);
    // Galat dihapus begitu isiannya sudah benar, tetapi tidak diganti-ganti
    // selama mengetik, agar pembaca layar tidak terus mengumumkannya.
    if (error && !validateTitle(value)) setError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = validateTitle(text);
    if (message) {
      setError(message);
      inputRef.current?.focus();
      return;
    }
    onAdd({ text: text.trim() });
    setText('');
    setError('');
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit} noValidate>
      <label className="todo-form-label" htmlFor="new-todo">
        Kegiatan baru
      </label>
      <div className="todo-form-row">
        <input
          id="new-todo"
          ref={inputRef}
          className="text-input"
          type="text"
          value={text}
          onChange={handleChange}
          placeholder="Misalnya: kerjakan laporan praktikum"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-todo-error' : undefined}
        />
        <button type="submit" className="button button-primary">
          Tambah
        </button>
      </div>
      {error && (
        <p className="field-error" id="new-todo-error" role="alert">
          {error}
        </p>
      )}
      <p className="todo-form-more">
        Perlu deskripsi, tenggat, atau prioritas?{' '}
        <Link to="/kegiatan/baru">Pakai formulir lengkap</Link>
      </p>
    </form>
  );
}
