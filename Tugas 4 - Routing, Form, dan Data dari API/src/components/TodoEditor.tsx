import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { isPriority, PRIORITIES, todayIso } from '../todo.ts';
import type { Priority, TodoFields } from '../types.ts';
import { LIMITS, validateTodo, type TodoFormValues } from '../validation.ts';

type Field = keyof TodoFormValues;

type TodoEditorProps = {
  initialValues: TodoFormValues;
  // Tenggat sebelum diubah; '' untuk kegiatan baru. Lihat validateDueDate.
  originalDueDate: string;
  submitLabel: string;
  onSubmit: (fields: TodoFields) => void;
  onCancel: () => void;
};

// Urutan kolom di formulir, dipakai juga untuk urutan daftar galat.
const FIELD_ORDER: Field[] = ['text', 'description', 'dueDate', 'priority'];
const FIELD_IDS: Record<Field, string> = {
  text: 'field-text',
  description: 'field-description',
  dueDate: 'field-dueDate',
  priority: 'field-priority-rendah',
};

// State lokal:
// - values: isi setiap kolom
// - touched: kolom yang sudah pernah ditinggalkan (blur)
// - submitCount: berapa kali tombol Simpan ditekan
// errors TIDAK disimpan sebagai state. Nilainya dihitung ulang dari values
// setiap render, jadi selalu sesuai dengan isi kolom saat itu.
export default function TodoEditor({
  initialValues,
  originalDueDate,
  submitLabel,
  onSubmit,
  onCancel,
}: TodoEditorProps) {
  const [values, setValues] = useState<TodoFormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitCount, setSubmitCount] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  const errors = validateTodo(values, { originalDueDate });
  const hasErrors = Object.keys(errors).length > 0;

  // Galat sebuah kolom baru ditampilkan setelah kolom itu ditinggalkan atau
  // setelah formulir dikirim. Tujuannya agar pengguna tidak langsung
  // dimarahi "Judul wajib diisi" sebelum sempat mengetik apa pun.
  function visibleError(field: Field): string | undefined {
    return touched[field] || submitCount > 0 ? errors[field] : undefined;
  }

  // Setelah submit yang gagal, fokus dipindah ke ringkasan galat supaya
  // pembaca layar langsung membacakan apa saja yang perlu diperbaiki.
  useEffect(() => {
    if (submitCount > 0 && hasErrors) summaryRef.current?.focus();
    // Sengaja hanya bergantung pada submitCount: ringkasan tidak boleh
    // merebut fokus setiap kali pengguna mengetik.
  }, [submitCount]);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const name = event.target.name as Field;
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  function handleBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const name = event.target.name as Field;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitCount((count) => count + 1);
    // isPriority di sini hanya untuk mempersempit tipe string menjadi
    // Priority; kalau prioritasnya tidak valid, hasErrors sudah true.
    if (hasErrors || !isPriority(values.priority)) return;
    onSubmit({
      text: values.text.trim(),
      description: values.description.trim(),
      dueDate: values.dueDate,
      priority: values.priority,
    });
  }

  // Mencegah klik tombol hilang akibat pergeseran tata letak.
  //
  // Urutan event saat tombol diklik: mousedown → (fokus pindah, kolom yang
  // tadi aktif kena blur) → mouseup → click. Blur menandai kolom sebagai
  // touched, pesan galatnya muncul DI ATAS tombol, dan tombol terdorong ke
  // bawah ±30 px. mouseup lalu terjadi di luar tombol sehingga browser tidak
  // pernah mengirim click: pengguna harus mengklik dua kali.
  //
  // Dengan preventDefault pada mousedown, fokus tidak berpindah, blur tidak
  // terjadi sebelum click, dan handleSubmit yang menampilkan semua galat
  // sekaligus. Keyboard tidak terpengaruh karena Enter/Spasi tidak memicu
  // mousedown.
  function keepFocusOnMouseDown(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  function focusField(event: MouseEvent<HTMLAnchorElement>, field: Field) {
    event.preventDefault();
    document.getElementById(FIELD_IDS[field])?.focus();
  }

  // aria-describedby menggabungkan petunjuk dan galat (jika ada), sehingga
  // pembaca layar membacakan keduanya saat kolom difokus.
  function describedBy(field: Field, hintId: string): string | undefined {
    return [hintId, visibleError(field) && `${field}-error`].filter(Boolean).join(' ') || undefined;
  }

  const summaryErrors = FIELD_ORDER.filter((field) => errors[field]);
  const descriptionLength = values.description.trim().length;

  return (
    <form className="editor" onSubmit={handleSubmit} noValidate>
      {submitCount > 0 && hasErrors && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1} aria-labelledby="error-summary-title">
          <h2 id="error-summary-title" className="error-summary-title">
            Kegiatan belum disimpan. Periksa {summaryErrors.length} isian berikut:
          </h2>
          <ul>
            {summaryErrors.map((field) => (
              <li key={field}>
                <a href={`#${FIELD_IDS[field]}`} onClick={(event) => focusField(event, field)}>
                  {errors[field]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`field${visibleError('text') ? ' has-error' : ''}`}>
        <label className="field-label" htmlFor="field-text">
          Judul
        </label>
        <p className="field-hint" id="text-hint">
          {LIMITS.titleMin}–{LIMITS.titleMax} karakter.
        </p>
        {visibleError('text') && (
          <p className="field-error" id="text-error">
            {visibleError('text')}
          </p>
        )}
        <input
          id="field-text"
          name="text"
          className="text-input"
          type="text"
          value={values.text}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(visibleError('text'))}
          aria-describedby={describedBy('text', 'text-hint')}
          autoComplete="off"
        />
      </div>

      <div className={`field${visibleError('description') ? ' has-error' : ''}`}>
        <label className="field-label" htmlFor="field-description">
          Deskripsi <span className="field-optional">(opsional)</span>
        </label>
        <p className="field-hint" id="description-hint">
          Maksimal {LIMITS.descriptionMax} karakter.
        </p>
        {visibleError('description') && (
          <p className="field-error" id="description-error">
            {visibleError('description')}
          </p>
        )}
        <textarea
          id="field-description"
          name="description"
          className="text-input"
          rows={4}
          value={values.description}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(visibleError('description'))}
          aria-describedby={describedBy('description', 'description-hint')}
        />
        <p className={`field-counter${descriptionLength > LIMITS.descriptionMax ? ' is-over' : ''}`}>
          {descriptionLength}/{LIMITS.descriptionMax}
        </p>
      </div>

      <div className={`field${visibleError('dueDate') ? ' has-error' : ''}`}>
        <label className="field-label" htmlFor="field-dueDate">
          Tenggat <span className="field-optional">(opsional)</span>
        </label>
        <p className="field-hint" id="dueDate-hint">
          Tidak boleh sebelum hari ini.
        </p>
        {visibleError('dueDate') && (
          <p className="field-error" id="dueDate-error">
            {visibleError('dueDate')}
          </p>
        )}
        <input
          id="field-dueDate"
          name="dueDate"
          className="text-input date-input"
          type="date"
          min={todayIso()}
          value={values.dueDate}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(visibleError('dueDate'))}
          aria-describedby={describedBy('dueDate', 'dueDate-hint')}
        />
      </div>

      <fieldset
        className={`field${visibleError('priority') ? ' has-error' : ''}`}
        aria-describedby={visibleError('priority') ? 'priority-error' : undefined}
      >
        <legend className="field-label">Prioritas</legend>
        {visibleError('priority') && (
          <p className="field-error" id="priority-error">
            {visibleError('priority')}
          </p>
        )}
        <div className="radio-group">
          {(Object.entries(PRIORITIES) as Array<[Priority, string]>).map(([value, label]) => (
            <label key={value} className="radio-option" htmlFor={`field-priority-${value}`}>
              <input
                id={`field-priority-${value}`}
                type="radio"
                name="priority"
                value={value}
                checked={values.priority === value}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="editor-actions">
        <button type="submit" className="button button-primary" onMouseDown={keepFocusOnMouseDown}>
          {submitLabel}
        </button>
        <button type="button" className="button" onMouseDown={keepFocusOnMouseDown} onClick={onCancel}>
          Batal
        </button>
      </div>
    </form>
  );
}
