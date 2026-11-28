import TodoItem from './TodoItem.jsx';

// Tanpa state: hanya memetakan array todos menjadi TodoItem.
export default function TodoList({ todos, emptyMessage }) {
  if (todos.length === 0) {
    return <p className="todo-empty">{emptyMessage}</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  );
}
