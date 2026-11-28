import { useSearchParams } from 'react-router';
import FilterBar from '../components/FilterBar.tsx';
import TodoForm from '../components/TodoForm.tsx';
import TodoList from '../components/TodoList.tsx';
import { FILTERS, isFilterKey } from '../filters.ts';
import { usePageTitle } from '../hooks/usePageTitle.ts';
import type { FilterKey, Todo } from '../types.ts';

type TodoListPageProps = {
  todos: Todo[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
};

export default function TodoListPage({
  todos,
  onAdd,
  onToggle,
  onUpdate,
  onDelete,
  onClearCompleted,
}: TodoListPageProps) {
  usePageTitle('Daftar Kegiatan');

  // Filter kini disimpan di URL (?filter=aktif), bukan di useState, jadi
  // tampilan yang sedang difilter bisa di-bookmark dan tetap sama setelah
  // kembali dari halaman detail. Nilai yang tidak dikenal dianggap "semua".
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('filter');
  const filter: FilterKey = isFilterKey(requested) ? requested : 'semua';

  function changeFilter(value: FilterKey) {
    setSearchParams(value === 'semua' ? {} : { filter: value }, { replace: true });
  }

  const visibleTodos = todos.filter(FILTERS[filter].test);
  const activeCount = todos.filter(FILTERS.aktif.test).length;
  const counts = {
    semua: todos.length,
    aktif: activeCount,
    selesai: todos.length - activeCount,
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Daftar Kegiatan</h1>
        <p className="page-summary" aria-live="polite">
          {todos.length === 0
            ? 'Belum ada kegiatan.'
            : `${activeCount} dari ${todos.length} kegiatan belum selesai.`}
        </p>
      </div>
      <TodoForm onAdd={onAdd} />
      <FilterBar
        filter={filter}
        counts={counts}
        onFilterChange={changeFilter}
        onClearCompleted={onClearCompleted}
      />
      <TodoList
        todos={visibleTodos}
        emptyMessage={FILTERS[filter].emptyMessage}
        onToggle={onToggle}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    </>
  );
}
