import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TodoDetailPage from './pages/TodoDetailPage.jsx';
import TodoListPage from './pages/TodoListPage.jsx';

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
  // Satu-satunya sumber data kegiatan. Setiap halaman hanya menerima salinan
  // lewat props dan meminta perubahan lewat fungsi callback, sama seperti
  // komponen di Tugas 3. Karena App tidak pernah di-unmount saat pindah rute,
  // data tetap sama di semua halaman.
  const [todos, setTodos] = useLocalStorage(STORAGE_KEY, [], isTodoList);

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

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          index
          element={
            <TodoListPage
              todos={todos}
              onAdd={addTodo}
              onToggle={toggleTodo}
              onUpdate={updateTodo}
              onDelete={deleteTodo}
              onClearCompleted={clearCompleted}
            />
          }
        />
        <Route
          path="kegiatan/:id"
          element={<TodoDetailPage todos={todos} onToggle={toggleTodo} onDelete={deleteTodo} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
