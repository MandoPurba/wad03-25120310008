import { useState } from 'react';
import TodoForm from './components/TodoForm.jsx';
import TodoList from './components/TodoList.jsx';

export default function App() {
  // Satu-satunya sumber data kegiatan. Komponen lain hanya menerima salinan
  // lewat props dan meminta perubahan lewat fungsi callback.
  const [todos, setTodos] = useState([]);

  function addTodo(text) {
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text, done: false }]);
  }

  return (
    <main className="app">
      <h1 className="app-title">Daftar Kegiatan</h1>
      <TodoForm onAdd={addTodo} />
      <TodoList todos={todos} emptyMessage="Belum ada kegiatan." />
    </main>
  );
}
