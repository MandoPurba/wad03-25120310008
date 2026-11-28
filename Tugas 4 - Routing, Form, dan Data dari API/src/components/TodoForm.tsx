import { useState, type FormEvent } from 'react';

type TodoFormProps = {
  onAdd: (text: string) => void;
};

// State lokal: teks yang sedang diketik. Baru dikirim ke App lewat onAdd
// saat formulir disubmit, lalu dikosongkan lagi.
export default function TodoForm({ onAdd }: TodoFormProps) {
  const [text, setText] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setText('');
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <label className="todo-form-label" htmlFor="new-todo">
        Kegiatan baru
      </label>
      <div className="todo-form-row">
        <input
          id="new-todo"
          className="text-input"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Misalnya: kerjakan laporan praktikum"
          maxLength={120}
          autoComplete="off"
        />
        <button type="submit" className="button button-primary" disabled={!text.trim()}>
          Tambah
        </button>
      </div>
    </form>
  );
}
