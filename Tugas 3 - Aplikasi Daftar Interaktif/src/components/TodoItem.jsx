export default function TodoItem({ todo, onToggle, onDelete }) {
  const checkboxId = `todo-${todo.id}`;

  return (
    <li className={`todo-item${todo.done ? ' is-done' : ''}`}>
      <input
        id={checkboxId}
        className="todo-check"
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
      />
      <label className="todo-text" htmlFor={checkboxId}>
        {todo.text}
      </label>
      <div className="todo-actions">
        <button
          type="button"
          className="button button-danger"
          onClick={() => onDelete(todo.id)}
          aria-label={`Hapus "${todo.text}"`}
        >
          Hapus
        </button>
      </div>
    </li>
  );
}
