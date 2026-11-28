# Tugas 4 — Routing, Form, dan Data dari API

**Nama:** Romando Purba
**NIM:** 25120310008
**Kerangka:** React 19 + TypeScript 7 + React Router 8 + Vite 8

Lanjutan aplikasi daftar kegiatan dari Tugas 3. Tambahannya:

- beberapa halaman dengan routing;
- formulir tambah/ubah kegiatan dengan validasi dan pesan galat;
- halaman hari libur Indonesia dari API publik, lengkap dengan status memuat
  dan penanganan galat.

Kode Tugas 3 disalin apa adanya pada commit `258c810`, lalu seluruh pekerjaan
Tugas 4 dibangun di atasnya. Perubahannya bisa dibandingkan dengan
`git diff 258c810 -- "Tugas 4 - Routing, Form, dan Data dari API"`.

## Menjalankan

```bash
cd "Tugas 4 - Routing, Form, dan Data dari API"
npm install
npm run dev         # http://localhost:5173
npm run typecheck   # pemeriksaan tipe saja
npm run build       # tsc --noEmit lalu vite build; galat tipe menggagalkan build
```

## Halaman dan rute

| Rute | Halaman | Isi |
|---|---|---|
| `/` | `TodoListPage` | Daftar kegiatan, formulir cepat, dan filter. Filter disimpan di URL (`?filter=aktif`). |
| `/kegiatan/baru` | `TodoFormPage` | Formulir lengkap untuk kegiatan baru. Bisa diisi otomatis lewat `?judul=&tenggat=`. |
| `/kegiatan/:id` | `TodoDetailPage` | Detail satu kegiatan: status, prioritas, tenggat, deskripsi, tanggal dibuat. |
| `/kegiatan/:id/ubah` | `TodoFormPage` | Formulir yang sama, sudah terisi data kegiatan. |
| `/hari-libur` | `HolidaysPage` | Hari libur Indonesia dari API. Tahun dipilih lewat `?tahun=2025`. |
| `*` | `NotFoundPage` | Halaman 404. `:id` yang tidak ada juga menampilkan pesan "tidak ditemukan". |

Semua rute dibungkus `Layout`, yang berisi header, navigasi `NavLink`
(`aria-current="page"` otomatis), skip link, dan `<Outlet />`. Setiap kali rute
berganti, fokus dipindah ke `<main>` dan judul tab diganti, supaya pengguna
pembaca layar tahu bahwa halamannya sudah berpindah.

## Struktur berkas

```
src/
├── main.tsx                  BrowserRouter + App
├── App.tsx                   pemilik state todos dan definisi rute
├── types.ts                  Todo, TodoFields, Priority, FilterKey
├── todo.ts                   createTodo, normalizeTodos, fungsi tanggal
├── validation.ts             aturan validasi formulir
├── filters.ts                definisi filter Semua/Aktif/Selesai
├── api/
│   └── holidays.ts           URL API, tipe Holiday, parseHolidays
├── hooks/
│   ├── useLocalStorage.ts    state yang tersimpan di localStorage
│   ├── useFetch.ts           ambil data + status memuat/galat/coba lagi
│   └── usePageTitle.ts       judul tab per halaman
├── components/
│   ├── Layout.tsx            header, navigasi, <Outlet />
│   ├── TodoForm.tsx          formulir cepat (judul saja)
│   ├── TodoEditor.tsx        formulir lengkap + validasi
│   ├── FilterBar.tsx
│   ├── TodoList.tsx
│   └── TodoItem.tsx
└── pages/
    ├── TodoListPage.tsx
    ├── TodoDetailPage.tsx
    ├── TodoFormPage.tsx
    ├── HolidaysPage.tsx
    └── NotFoundPage.tsx
```

## Alur state

Prinsip dari Tugas 3 tetap berlaku: **data kegiatan hanya ada di `App`**.
Halaman menerima `todos` dan callback lewat props. `App` tidak pernah
di-unmount saat pindah rute, jadi semua halaman melihat data yang sama.

| Di mana | State | Keterangan |
|---|---|---|
| `App` | `todos` | `useLocalStorage('tugas4.todos', [], normalizeTodos)`. Data berbentuk Tugas 3 dilengkapi nilai bawaan, tidak dibuang. |
| URL | `filter`, `tahun`, `:id` | Dibaca dengan `useSearchParams` / `useParams`. Bisa di-bookmark dan ikut tombol Kembali. Nilai yang tidak dikenal jatuh ke nilai bawaan. |
| `TodoEditor` | `values`, `touched`, `submitCount` | `errors` **tidak** disimpan, tetapi dihitung ulang dari `values` setiap render. |
| `TodoForm` | `text`, `error` | Formulir cepat. Memakai `validateTitle` yang sama dengan formulir lengkap. |
| `useFetch` | `attempt`, `result` | `result` disimpan bersama kunci permintaannya. Hasil untuk tahun lain otomatis dianggap "memuat". |

`TodoItem` di Tugas 3 punya state `isEditing` dan `draft`. Sekarang mengubah
kegiatan punya halaman sendiri, jadi `TodoItem` tidak lagi punya state.

## Formulir dan validasi

| Kolom | Aturan | Contoh pesan |
|---|---|---|
| Judul | wajib, 3–120 karakter (setelah spasi di tepi dibuang) | "Judul minimal 3 karakter (sekarang 2)." |
| Deskripsi | opsional, maksimal 500 karakter, ada penghitung | "Deskripsi maksimal 500 karakter (sekarang 501)." |
| Tenggat | opsional, tidak boleh sebelum hari ini; saat mengubah, tenggat lama yang sudah lewat boleh dipertahankan | "Tenggat tidak boleh sebelum hari ini." |
| Prioritas | Rendah, Sedang, atau Tinggi | "Pilih salah satu prioritas." |

Cara galat ditampilkan:

- **Kapan muncul.** Galat sebuah kolom baru muncul setelah kolom itu
  ditinggalkan (blur) atau setelah formulir dikirim. Setelah muncul, pesannya
  diperbarui seiring pengguna mengetik.
- **Ringkasan galat.** Submit yang gagal menampilkan ringkasan galat di atas
  formulir dan memindahkan fokus ke sana. Setiap butirnya adalah tautan ke kolom
  yang bermasalah.
- **Aksesibilitas.** Setiap kolom memakai `aria-invalid`, dan
  `aria-describedby` menunjuk ke petunjuk sekaligus pesan galatnya.
- **Tanggal.** Dihitung menurut jam perangkat, bukan UTC. Untuk WIB,
  `new Date().toISOString()` masih menghasilkan tanggal kemarin antara pukul
  00.00 dan 07.00.

## Data dari API

**Sumber:** <https://api-harilibur.netlify.app/api?year=2026>. Gratis, tanpa
kunci, dan mengirim `Access-Control-Allow-Origin: *`.

API ini dipilih setelah membandingkan beberapa API yang diuji langsung
(November 2026):

| API | Hasil uji |
|---|---|
| api-harilibur.netlify.app | Aktif. Untuk 2026 ada 16 libur nasional + 7 peringatan, termasuk Idul Fitri, Nyepi, dan Waisak. |
| date.nager.at | Aktif dan stabil, tetapi untuk Indonesia 2026 hanya ada 8 hari libur, tanpa hari raya berkalender bulan. |
| dayoffapi.vercel.app, api-harilibur.vercel.app | Mati (HTTP 402, *deployment disabled*). |
| libur.deno.dev, api.holidayapi.id | Tidak merespons. |

**Keanehan data yang ditangani** di `parseHolidays`:

1. Tanggal tidak selalu dua digit, misalnya `"2026-01-1"`. Tanggal seperti ini
   dinormalkan menjadi `"2026-01-01"`, lalu divalidasi.
2. Urutan data acak, jadi diurutkan menurut tanggal.
3. Tahun tanpa data (misalnya 2027) tidak menghasilkan galat HTTP, melainkan
   `200` dengan `[]`. Aplikasi menampilkannya sebagai "data belum tersedia",
   bukan sebagai galat.
4. Respons yang bentuknya tidak sesuai ditolak seluruhnya, sehingga aplikasi
   tidak crash di tengah render.

**Status dan galat** (`useFetch`):

| Keadaan | Tampilan |
|---|---|
| Memuat | `role="status"` dengan spinner: "Memuat hari libur tahun 2026…" |
| Berhasil | Ringkasan jumlah, libur nasional berikutnya, dan daftar. Hari libur yang akan datang punya tombol "Jadikan kegiatan". |
| Tidak ada koneksi | "Tidak dapat terhubung ke server hari libur. Periksa koneksi internet Anda, lalu coba lagi." |
| Timeout 10 detik | "Server hari libur tidak merespons dalam 10 detik…" |
| HTTP 5xx / 429 / lainnya | Pesan sesuai jenisnya, termasuk kodenya, misalnya "(kode 503)" |
| Data tidak bisa dibaca | "Data dari server tidak bisa dibaca. Format datanya mungkin sudah berubah." |

Semua galat memakai `role="alert"` dan menyediakan tombol **Coba lagi**.
Permintaan dibatalkan dengan `AbortController` saat pengguna pindah halaman atau
mengganti tahun, sehingga respons lama yang datang terlambat tidak bisa menimpa
data yang lebih baru.

## Pengujian

Semua diuji di Chromium (Playwright) terhadap hasil `npm run build`:

| Rangkaian | Hasil | Cakupan |
|---|---|---|
| Routing | lulus | detail via `:id`, 404, `:id` tidak ada, filter di URL bertahan setelah reload, fokus pindah ke `<main>`, `aria-current` |
| Formulir | 35/35 | setiap aturan validasi, ringkasan galat, fokus, `aria-*`, tambah, ubah, batal, tenggat lama, migrasi data Tugas 3 |
| API | 26/26 | data asli, memuat, 500 lalu Coba lagi, koneksi putus, timeout, 3 jenis data rusak, tahun kosong, ganti tahun, *race*, pindah halaman saat memuat, "Jadikan kegiatan" |

Galat API disimulasikan dengan `page.route()` milik Playwright, karena server
sungguhan tidak bisa diminta gagal sesuai keinginan.

## Keterbatasan yang diketahui

- api-harilibur adalah layanan komunitas. Kalau layanannya mati seperti dua API
  vercel di atas, halaman Hari Libur hanya akan menampilkan galat (dengan pesan
  dan tombol Coba lagi), sementara bagian aplikasi lainnya tetap berjalan.
- Data cuti bersama tidak tersedia di API ini, dan data tahun 2027 belum ada.
- Menghapus kegiatan belum bisa dibatalkan (*undo*).
