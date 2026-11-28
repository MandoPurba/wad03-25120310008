import { FILTERS } from '../filters.js';

// Tanpa state: filter yang aktif dan jumlah tiap kategori datang dari App,
// dan setiap klik hanya diteruskan ke App lewat onFilterChange.
export default function FilterBar({ filter, counts, onFilterChange, onClearCompleted }) {
  return (
    <div className="filter-bar">
      <div className="filter-group" role="group" aria-label="Tampilkan kegiatan">
        {Object.entries(FILTERS).map(([value, { label }]) => (
          <button
            key={value}
            type="button"
            className="filter-button"
            aria-pressed={filter === value}
            onClick={() => onFilterChange(value)}
          >
            {label} <span className="filter-count">{counts[value]}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="button button-link"
        onClick={onClearCompleted}
        disabled={counts.selesai === 0}
      >
        Hapus yang selesai
      </button>
    </div>
  );
}
