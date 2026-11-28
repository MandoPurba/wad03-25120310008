import { FILTERS } from '../filters.ts';
import type { FilterKey } from '../types.ts';

type FilterBarProps = {
  filter: FilterKey;
  counts: Record<FilterKey, number>;
  onFilterChange: (filter: FilterKey) => void;
  onClearCompleted: () => void;
};

// Tanpa state: filter yang aktif dan jumlah tiap kategori datang dari App,
// dan setiap klik hanya diteruskan ke App lewat onFilterChange.
export default function FilterBar({
  filter,
  counts,
  onFilterChange,
  onClearCompleted,
}: FilterBarProps) {
  return (
    <div className="filter-bar">
      <div className="filter-group" role="group" aria-label="Tampilkan kegiatan">
        {(Object.keys(FILTERS) as FilterKey[]).map((value) => (
          <button
            key={value}
            type="button"
            className="filter-button"
            aria-pressed={filter === value}
            onClick={() => onFilterChange(value)}
          >
            {FILTERS[value].label} <span className="filter-count">{counts[value]}</span>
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
