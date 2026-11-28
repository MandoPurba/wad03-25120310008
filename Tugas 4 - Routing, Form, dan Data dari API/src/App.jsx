import { useState } from 'react';
import FilterBar from './components/FilterBar.jsx';
import TodoForm from './components/TodoForm.jsx';
import TodoList from './components/TodoList.jsx';
import { FILTERS } from './filters.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';

const STORAGE_KEY = 'tugas3.todos';

function isTodoList(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (todo) =>
        typeof todo?.id === 'string' &&
        typeof todo.text === 'string' &&
        typeof todo.done === 'boolean',
    )
  );
}

export default function App() {
  // Satu-satunya sumber data kegiatan. Komponen lain hanya menerima salinan
  // lewat props dan meminta perubahan lewat fungsi callback.
  const [todos, setTodos] = useLocalStorage(STORAGE_KEY, [], isTodoList);
  const [filter, setFilter] = useState('semua');

  function addTodo(text) {
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text, done: false }]);
  }

  function toggleTodo(id) {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
    );
  }

  function updateTodo(id, text) {
    setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, text } : todo)));
  }

  function deleteTodo(id) {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  }

  function clearCompleted() {
    setTodos((prev) => prev.filter((todo) => !todo.done));
  }

  // Nilai turunan: dihitung ulang dari todos dan filter setiap render,
  // bukan disimpan sebagai state terpisah, jadi tidak mungkin tidak sinkron.
  const visibleTodos = todos.filter(FILTERS[filter].test);
  const activeCount = todos.filter(FILTERS.aktif.test).length;
  const counts = {
    semua: todos.length,
    aktif: activeCount,
    selesai: todos.length - activeCount,
  };

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Daftar Kegiatan</h1>
        <p className="app-summary" aria-live="polite">
          {todos.length === 0
            ? 'Belum ada kegiatan.'
            : `${activeCount} dari ${todos.length} kegiatan belum selesai.`}
        </p>
      </header>
      <TodoForm onAdd={addTodo} />
      <FilterBar
        filter={filter}
        counts={counts}
        onFilterChange={setFilter}
        onClearCompleted={clearCompleted}
      />
      <TodoList
        todos={visibleTodos}
        emptyMessage={FILTERS[filter].emptyMessage}
        onToggle={toggleTodo}
        onUpdate={updateTodo}
        onDelete={deleteTodo}
      />
    </main>
  );
}
