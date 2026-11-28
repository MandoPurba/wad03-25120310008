# Tugas 3 — Aplikasi Daftar Interaktif

**Nama:** Romando Purba
**NIM:** 25120310008
**Kerangka:** React 19 + Vite 8

Aplikasi daftar kegiatan (to-do) dengan fitur tambah, ubah, hapus, tandai
selesai, dan filter. Data disimpan di `localStorage`, jadi tetap ada setelah
halaman dimuat ulang.

## Menjalankan

```bash
cd "Tugas 3 - Aplikasi Daftar Interaktif"
npm install
npm run dev        # server pengembangan di http://localhost:5173
npm run build      # hasil produksi di dist/
```

## Fitur

| Fitur | Cara pakai |
|---|---|
| Tambah | Ketik di kolom "Kegiatan baru", tekan Enter atau Tambah. Teks kosong ditolak. |
| Tandai selesai | Centang kotak di kiri kegiatan. Klik teksnya juga bisa, karena teks adalah `label` kotak centang. |
| Ubah | Tombol Ubah membuka kolom isian. Enter atau Simpan menyimpan, Escape atau Batal membatalkan. |
| Hapus | Tombol Hapus pada tiap kegiatan, atau "Hapus yang selesai" untuk semua yang sudah dicentang. |
| Filter | Semua / Aktif / Selesai, lengkap dengan jumlah kegiatan di tiap filter. |
| Simpan otomatis | Setiap perubahan langsung ditulis ke `localStorage` dengan kunci `tugas3.todos`. |

## Struktur berkas

```
src/
├── main.jsx                  titik masuk, memasang <App> ke #root
├── App.jsx                   pemilik state todos dan filter
├── filters.js                label, aturan, dan pesan kosong tiap filter
├── hooks/
│   └── useLocalStorage.js    useState yang tersambung ke localStorage
├── components/
│   ├── TodoForm.jsx          formulir tambah kegiatan
│   ├── FilterBar.jsx         tombol filter dan "Hapus yang selesai"
│   ├── TodoList.jsx          daftar atau pesan kosong
│   └── TodoItem.jsx          satu kegiatan: centang, ubah, hapus
└── index.css
```

## Diagram komponen

![Diagram komponen](docs/diagram-komponen.svg)

## Alur state setiap komponen

Prinsipnya satu: **data kegiatan hanya disimpan di `App`**. Komponen lain
menerima data lewat props dan meminta perubahan lewat fungsi callback. Tidak ada
komponen anak yang memegang salinan `todos` sendiri, jadi tidak mungkin ada dua
versi data yang berbeda.

### `App`

| | |
|---|---|
| **State** | `todos` — array `{ id, text, done }`, dibuat dengan `useLocalStorage`. `filter` — `'semua'`, `'aktif'`, atau `'selesai'`, dibuat dengan `useState`. |
| **Nilai turunan** | `visibleTodos` (todos yang lolos filter) dan `counts` (jumlah per filter). Keduanya **dihitung ulang setiap render**, tidak disimpan sebagai state. Kalau disimpan, setiap kali `todos` berubah kita harus ingat memperbaruinya juga, dan kalau lupa angkanya jadi salah. |
| **Fungsi pengubah** | `addTodo`, `toggleTodo`, `updateTodo`, `deleteTodo`, `clearCompleted`, dan `setFilter`. Semuanya memakai bentuk `setTodos((prev) => ...)` dan selalu membuat array/objek **baru** (`map`, `filter`, spread), tidak pernah mengubah `prev` secara langsung. React membandingkan referensi, jadi kalau array lama yang diubah, React tidak tahu ada perubahan. |

### `TodoForm`

| | |
|---|---|
| **Props** | `onAdd(text)` |
| **State lokal** | `text` — isi kolom yang sedang diketik (*controlled input*). |
| **Alur** | Setiap ketikan → `setText`. Saat submit: `preventDefault`, trim, tolak jika kosong, panggil `onAdd(trimmed)`, lalu `setText('')`. `App` tidak tahu apa-apa tentang ketikan sampai formulir disubmit. |

### `FilterBar`

| | |
|---|---|
| **Props** | `filter`, `counts`, `onFilterChange(nilai)`, `onClearCompleted()` |
| **State lokal** | Tidak ada. |
| **Alur** | Tombol yang aktif ditentukan dari props `filter` (`aria-pressed`). Klik tombol → `onFilterChange('aktif')` → `App` memanggil `setFilter` → render ulang → `FilterBar` menerima `filter` baru. Tombol "Hapus yang selesai" nonaktif jika `counts.selesai === 0`. |

### `TodoList`

| | |
|---|---|
| **Props** | `todos` (yang sudah difilter), `emptyMessage`, `onToggle`, `onUpdate`, `onDelete` |
| **State lokal** | Tidak ada. |
| **Alur** | Kalau `todos` kosong, tampilkan `emptyMessage`. Kalau tidak, petakan setiap kegiatan menjadi `<TodoItem key={todo.id}>` dan teruskan ketiga callback apa adanya. `key` memakai `id`, bukan indeks array, supaya state lokal `TodoItem` (misalnya mode ubah) tetap menempel ke kegiatan yang benar ketika daftar berubah urutan atau ada yang dihapus. |

### `TodoItem`

| | |
|---|---|
| **Props** | `todo`, `onToggle(id)`, `onUpdate(id, text)`, `onDelete(id)` |
| **State lokal** | `isEditing` — sedang mode ubah atau tidak. `draft` — teks sementara selama diubah. |
| **Alur** | Centang → `onToggle(todo.id)`. Hapus → `onDelete(todo.id)`. Ubah → `draft` diisi `todo.text`, `isEditing = true`. Selama mengetik hanya `draft` yang berubah; `App` belum tahu. Simpan/Enter → `onUpdate(todo.id, draft.trim())`, `isEditing = false`. Batal/Escape → `isEditing = false` saja, data di `App` tidak tersentuh. Sebuah `useEffect` memindahkan fokus ke kolom ubah saat mode dibuka dan mengembalikannya ke tombol Ubah saat ditutup. |

### `useLocalStorage` (custom hook)

| | |
|---|---|
| **Masukan** | `key`, `initialValue`, `isValid` |
| **Baca** | Di *lazy initializer* `useState(() => ...)`, jadi hanya sekali saat komponen pertama dipasang. JSON rusak, data yang gagal `isValid`, atau `localStorage` yang diblokir membuat nilai kembali ke `initialValue`. |
| **Tulis** | `useEffect` dengan dependensi `[key, value]`: setiap kali `todos` berubah, nilainya ditulis ulang sebagai JSON. |

### Contoh: apa yang terjadi saat kegiatan dicentang

1. Pengguna mencentang kotak di `TodoItem` milik kegiatan `id = "a2"`.
2. `TodoItem` memanggil `onToggle("a2")` — fungsi ini sebenarnya `toggleTodo` milik `App` yang diteruskan lewat `TodoList`.
3. `App` menjalankan `setTodos((prev) => prev.map(...))` dan menghasilkan array baru dengan `done` kegiatan `a2` dibalik.
4. React me-render ulang `App`. `visibleTodos` dan `counts` dihitung ulang dari `todos` yang baru.
5. Props baru turun: `FilterBar` menampilkan jumlah baru, `TodoList` dan `TodoItem` menampilkan kotak yang tercentang dan teks bergaris.
6. Efek di `useLocalStorage` berjalan karena `todos` berubah, dan menulis array baru ke `localStorage`.

## Pengujian

Diuji otomatis di Chromium (Playwright) terhadap hasil `npm run build`.
**30 dari 30 pemeriksaan lulus**, mencakup:

- tambah, termasuk menolak teks kosong dan teks yang hanya spasi;
- tandai selesai dan batalkan;
- ubah, termasuk Escape membatalkan, Simpan nonaktif saat draf kosong, dan perpindahan fokus;
- hapus satu kegiatan dan hapus semua yang selesai;
- ketiga filter beserta jumlah dan pesan kosongnya;
- data bertahan setelah muat ulang;
- JSON rusak dan data berbentuk salah di `localStorage` tidak membuat aplikasi crash;
- tidak ada scroll horizontal pada lebar 360 px, walaupun ada teks panjang tanpa spasi;
- tidak ada error di konsol.

Kontras warna diukur dengan rumus WCAG 2.1 untuk tema terang dan gelap.
Semua pasangan lolos AA; yang terendah 4.83:1, yaitu teks kegiatan selesai di
tema terang.

## Tangkapan layar

| Desktop 1280 px | Ponsel 360 px |
|---|---|
| ![Semua kegiatan](screenshots/01-desktop-semua.png) | ![Ponsel](screenshots/05-ponsel-360.png) |
| ![Filter Aktif](screenshots/02-desktop-filter-aktif.png) | ![Ponsel tema gelap](screenshots/06-ponsel-360-gelap.png) |
| ![Mode ubah](screenshots/03-desktop-mode-ubah.png) | |
| ![Filter Selesai kosong](screenshots/04-desktop-filter-selesai-kosong.png) | |
