import TodoItem from './TodoItem.jsx';

// Tanpa state: hanya memetakan array todos menjadi TodoItem dan meneruskan
// callback dari App ke setiap item.
export default function TodoList({ todos, emptyMessage, onToggle, onUpdate, onDelete }) {
  if (todos.length === 0) {
    return <p className="todo-empty">{emptyMessage}</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
