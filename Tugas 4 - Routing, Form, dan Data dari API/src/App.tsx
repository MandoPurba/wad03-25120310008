import { Route, Routes } from 'react-router';
import Layout from './components/Layout.tsx';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import HolidaysPage from './pages/HolidaysPage.tsx';
import NotFoundPage from './pages/NotFoundPage.tsx';
import TodoDetailPage from './pages/TodoDetailPage.tsx';
import TodoFormPage from './pages/TodoFormPage.tsx';
import TodoListPage from './pages/TodoListPage.tsx';
import { createTodo, normalizeTodos } from './todo.ts';
import type { Todo, TodoFields } from './types.ts';

const STORAGE_KEY = 'tugas4.todos';

export default function App() {
  // Satu-satunya sumber data kegiatan. Setiap halaman hanya menerima salinan
  // lewat props dan meminta perubahan lewat fungsi callback, sama seperti
  // komponen di Tugas 3. Karena App tidak pernah di-unmount saat pindah rute,
  // data tetap sama di semua halaman.
  const [todos, setTodos] = useLocalStorage<Todo[]>(STORAGE_KEY, [], normalizeTodos);

  // Mengembalikan id kegiatan baru, supaya halaman formulir bisa langsung
  // pindah ke halaman detailnya.
  function addTodo(fields: Pick<TodoFields, 'text'> & Partial<TodoFields>): string {
    const todo = createTodo(fields);
    setTodos((prev) => [...prev, todo]);
    return todo.id;
  }

  function toggleTodo(id: string) {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
    );
  }

  function updateTodo(id: string, fields: TodoFields) {
    setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, ...fields } : todo)));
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
              onDelete={deleteTodo}
              onClearCompleted={clearCompleted}
            />
          }
        />
        <Route
          path="kegiatan/baru"
          element={<TodoFormPage todos={todos} onCreate={addTodo} onUpdate={updateTodo} />}
        />
        <Route
          path="kegiatan/:id"
          element={<TodoDetailPage todos={todos} onToggle={toggleTodo} onDelete={deleteTodo} />}
        />
        <Route
          path="kegiatan/:id/ubah"
          element={<TodoFormPage todos={todos} onCreate={addTodo} onUpdate={updateTodo} />}
        />
        <Route path="hari-libur" element={<HolidaysPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
