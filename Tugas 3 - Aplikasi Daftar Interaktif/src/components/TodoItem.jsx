export default function TodoItem({ todo }) {
  return (
    <li className="todo-item">
      <span className="todo-text">{todo.text}</span>
    </li>
  );
}
