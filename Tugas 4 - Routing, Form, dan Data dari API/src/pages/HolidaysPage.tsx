import { Link, useSearchParams } from 'react-router';
import { holidaysUrl, parseHolidays, type Holiday } from '../api/holidays.ts';
import { useFetch, type FetchError } from '../hooks/useFetch.ts';
import { usePageTitle } from '../hooks/usePageTitle.ts';
import { describeDueDate, formatDate, todayIso } from '../todo.ts';

const API_HOME = 'https://api-harilibur.netlify.app';

// Pesan untuk setiap jenis galat: menjelaskan apa yang terjadi dan apa
// yang bisa dilakukan pengguna, bukan sekadar "Error".
function describeError(error: FetchError): string {
  switch (error.kind) {
    case 'network':
      return 'Tidak dapat terhubung ke server hari libur. Periksa koneksi internet Anda, lalu coba lagi.';
    case 'timeout':
      return 'Server hari libur tidak merespons dalam 10 detik. Coba lagi beberapa saat lagi.';
    case 'http':
      if (error.status === 429) {
        return 'Terlalu banyak permintaan ke server. Tunggu sebentar, lalu coba lagi.';
      }
      if (error.status >= 500) {
        return `Server hari libur sedang bermasalah (kode ${error.status}). Coba lagi nanti.`;
      }
      return `Server menolak permintaan (kode ${error.status}).`;
    case 'invalid-data':
      return 'Data dari server tidak bisa dibaca. Format datanya mungkin sudah berubah.';
  }
}

function newTodoLink(holiday: Holiday): string {
  const params = new URLSearchParams({ judul: holiday.name, tenggat: holiday.date });
  return `/kegiatan/baru?${params}`;
}

export default function HolidaysPage() {
  // Tahun dibaca dari URL (?tahun=2025) agar bisa di-bookmark. Hanya tahun di
  // daftar pilihan yang diterima; nilai lain dianggap tahun ini.
  const [searchParams, setSearchParams] = useSearchParams();
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, index) => currentYear - 3 + index);
  const requested = Number(searchParams.get('tahun'));
  const year = yearOptions.includes(requested) ? requested : currentYear;

  usePageTitle(`Hari libur ${year}`);
  const holidays = useFetch(holidaysUrl(year), parseHolidays);

  function changeYear(value: string) {
    setSearchParams(Number(value) === currentYear ? {} : { tahun: value }, { replace: true });
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Hari Libur {year}</h1>
        <p className="page-summary">
          Libur nasional dan hari peringatan di Indonesia. Sumber data:{' '}
          <a href={API_HOME} className="text-link">
            api-harilibur
          </a>
          .
        </p>
      </div>

      <div className="toolbar">
        <label htmlFor="year-select" className="toolbar-label">
          Tahun
        </label>
        <select
          id="year-select"
          className="select-input"
          value={year}
          onChange={(event) => changeYear(event.target.value)}
        >
          {yearOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {holidays.status === 'loading' && (
        <p className="status-box" role="status">
          <span className="spinner" aria-hidden="true" />
          Memuat hari libur tahun {year}…
        </p>
      )}

      {holidays.status === 'error' && (
        <div className="status-box is-error" role="alert">
          <h2 className="status-title">Hari libur gagal dimuat</h2>
          <p>{describeError(holidays.error)}</p>
          <button type="button" className="button button-primary" onClick={holidays.retry}>
            Coba lagi
          </button>
        </div>
      )}

      {holidays.status === 'success' && <HolidayList holidays={holidays.data} year={year} />}
    </>
  );
}

function HolidayList({ holidays, year }: { holidays: Holiday[]; year: number }) {
  // API mengembalikan [] (bukan galat) untuk tahun yang belum ada datanya.
  if (holidays.length === 0) {
    return (
      <p className="todo-empty">
        Data hari libur tahun {year} belum tersedia di sumber data. Coba pilih tahun lain.
      </p>
    );
  }

  const today = todayIso();
  const nationalCount = holidays.filter((holiday) => holiday.isNational).length;
  const next = holidays.find((holiday) => holiday.isNational && holiday.date >= today);

  return (
    <>
      <p className="holiday-summary">
        {nationalCount} libur nasional dan {holidays.length - nationalCount} hari peringatan.
        {next && (
          <>
            {' '}
            Libur nasional berikutnya: <strong>{next.name}</strong>, {describeDueDate(next.date)}.
          </>
        )}
      </p>
      <ul className="holiday-list">
        {holidays.map((holiday) => {
          const isPast = holiday.date < today;
          return (
            <li key={`${holiday.date}-${holiday.name}`} className={`holiday${isPast ? ' is-past' : ''}`}>
              <div className="holiday-body">
                <p className="holiday-date">{formatDate(holiday.date)}</p>
                <p className="holiday-name">{holiday.name}</p>
                <p className="todo-meta">
                  <span className={`priority ${holiday.isNational ? 'priority-tinggi' : 'priority-rendah'}`}>
                    {holiday.isNational ? 'Libur nasional' : 'Peringatan'}
                  </span>
                  <span>{isPast ? 'sudah lewat' : describeDueDate(holiday.date)}</span>
                </p>
              </div>
              {!isPast && (
                <Link
                  to={newTodoLink(holiday)}
                  className="button"
                  aria-label={`Jadikan kegiatan: ${holiday.name}, ${formatDate(holiday.date)}`}
                >
                  Jadikan kegiatan
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
