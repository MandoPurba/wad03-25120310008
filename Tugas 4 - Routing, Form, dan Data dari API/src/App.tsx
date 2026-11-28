import { Route, Routes } from 'react-router';
import Layout from './components/Layout.tsx';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import NotFoundPage from './pages/NotFoundPage.tsx';
import TodoDetailPage from './pages/TodoDetailPage.tsx';
import TodoListPage from './pages/TodoListPage.tsx';
import type { Todo } from './types.ts';

const STORAGE_KEY = 'tugas3.todos';

function isTodoList(value: unknown): value is Todo[] {
  return (
    Array.isArray(value) &&
    value.every(
      (todo: Partial<Todo> | null) =>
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
  const [todos, setTodos] = useLocalStorage<Todo[]>(STORAGE_KEY, [], isTodoList);

  function addTodo(text: string) {
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text, done: false }]);
  }

  function toggleTodo(id: string) {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
    );
  }

  function updateTodo(id: string, text: string) {
    setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, text } : todo)));
  }

  function deleteTodo(id: string) {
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
