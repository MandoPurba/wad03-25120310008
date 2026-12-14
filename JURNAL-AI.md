# Jurnal AI

**Nama:** Romando Purba
**NIM:** 25120310008

---

## Entri 1 — Perbedaan HTTP GET dan POST (11 November 2026)

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (coding assistant berbasis CLI, model Claude Opus 5 dari Anthropic) |
| **Prompt** | "Jelaskan perbedaan HTTP GET dan POST." |
| **Hasil AI** | GET dipakai untuk **mengambil** data: parameter dikirim lewat query string URL (`/cari?q=html`), sifatnya *safe*, *idempotent*, dan *cacheable*, serta tidak membawa request body. POST dipakai untuk **mengirim** data agar diproses server: data ada di request body dengan jenis ditentukan header `Content-Type` (`application/x-www-form-urlencoded` atau `multipart/form-data`), sifatnya tidak *safe* dan tidak *idempotent*, tidak di-cache, dan ukuran datanya tidak dibatasi panjang URL. Ringkasnya: GET untuk membaca, POST untuk menulis/mengubah. |
| **Verifikasi** | MDN "HTTP request methods", "GET request method", "POST request method", "Content-Type", "Sending form data", glosarium "Idempotent" dan "Cacheable". Yang cocok: sifat *safe/idempotent/cacheable* pada GET, sifat tidak *safe*/tidak *idempotent* pada POST, dan dua `Content-Type` untuk form POST. |
| **Perubahan** | Saya koreksi tiga hal. (1) "GET tidak punya body" → MDN menyebut semantik body pada GET **tidak terdefinisi** dan sebagian server menolaknya dengan 4XX, jadi bukan dilarang mutlak oleh spesifikasi. (2) "POST tidak di-cache" → MDN: POST **cacheable jika** respons menyertakan *freshness information* + `Content-Location` yang cocok, hanya saja jarang diimplementasikan. (3) "Ukuran GET dibatasi panjang URL" saya tolak dalam bentuk angka: tidak ada batas 2048 karakter di spesifikasi HTTP, itu batas implementasi browser/server (warisan IE/IIS); server menjawab `414 URI Too Long` kalau terlampaui. Saya juga tambahkan catatan yang tidak disebut AI: POST **bukan** berarti lebih aman — yang mengenkripsi data adalah HTTPS, bukan pemilihan method. |

### Catatan verifikasi (rincian)

| Yang dicek | Hasil |
|---|---|
| GET: *safe*, *idempotent*, *cacheable* | Cocok. Tabel ringkasan MDN mencantumkan ketiganya, plus "Request has body: No". |
| "GET tidak boleh punya body" | Perlu diperhalus — semantiknya *undefined*, bukan terlarang. |
| "POST tidak bisa di-cache" | Perlu diperhalus — bisa, tetapi syaratnya jarang dipenuhi. |
| `Content-Type` form POST | Cocok. `application/x-www-form-urlencoded` (default, pasangan `key=value` dipisah `&`) dan `multipart/form-data` untuk upload berkas. |
| POST: tidak *safe*, tidak *idempotent* | Cocok dengan tabel MDN "HTTP request methods". |
| "GET maksimal 2048 karakter" | Tidak ada di MDN. MDN hanya menyebut sebagian browser dan server membatasi panjang URL, tanpa angka baku. |

Sumber:

- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/GET
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Type
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Sending_and_retrieving_form_data
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/414
- https://developer.mozilla.org/en-US/docs/Glossary/Idempotent
- https://developer.mozilla.org/en-US/docs/Glossary/Cacheable

---

# Tugas 2 — Halaman Profil Responsif dan Aksesibel

## Entri 2 — Membuat halaman profil (Langkah 1)

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (CLI, model Claude Opus 5 dari Anthropic) |
| **Prompt** | "Buat halaman profil dengan HTML dan CSS berisi header, navigasi, bagian tentang saya, daftar keterampilan, dan formulir kontak. Pakai HTML semantik dan buat responsif." |
| **Hasil AI** | Satu `index.html`, `style.css`, dan `script.js`. Strukturnya memakai `header`, dua `nav`, `main`, `aside`, `footer`, `section`, `article`, `figure`/`figcaption`, dan `dl`. Ada token warna di `:root`, menu hamburger dengan `aria-expanded` dan `aria-controls`, animasi mengetik di judul, serta penghormatan terhadap `prefers-reduced-motion`. |
| **Verifikasi** | Belum diverifikasi pada tahap ini. Sesuai instruksi tugas, hasil ini di-commit apa adanya pada commit `d2e802e` supaya bisa dibandingkan dengan versi setelah audit. |
| **Perubahan** | Tidak ada. Justru di sinilah letak gunanya: karena hasil mentahnya tersimpan utuh di Git, setiap temuan audit bisa ditunjuk baris dan commit-nya. |

**Catatan penting:** dua dari lima bagian yang saya minta ternyata **tidak dibuat
sama sekali** — daftar keterampilan dan formulir kontak. AI bahkan menaruh
komentar `<!-- Skills -->` di atas section Portfolio, seolah-olah bagian itu
sudah ada. Kalau saya menerima hasilnya begitu saja tanpa membaca, kekurangan ini
tidak akan ketahuan karena halamannya tetap terlihat rapi dan penuh.

## Entri 3 — Audit hasil AI (Langkah 2)

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5), dibantu Chrome headless untuk pengukuran |
| **Prompt** | "Audit halaman ini dengan daftar periksa: elemen semantik, teks alternatif gambar, kontras warna, label pada form, urutan fokus keyboard, dan tampilan pada 360 px dan 1280 px." |
| **Hasil AI** | AI menemukan 10 masalah, dan juga menyebut beberapa hal yang sudah benar: `.sr-only` memakai `clip-path` bukan `display:none`, animasi mengetik diberi `aria-hidden` dengan teks pengganti, serta Escape pada menu mengembalikan fokus ke tombol pemicu. |
| **Verifikasi** | Tidak ada yang saya percaya mentah-mentah. Kontras dihitung ulang dengan rumus WCAG 2.1 — 17 kombinasi, semuanya lolos AA, terendah 5.13:1. Formulir diuji dengan submit kosong dan submit valid. Lebar halaman diukur lewat `scrollWidth`: 345 px pada viewport 360 px dan 1265 px pada 1280 px, jadi tidak ada scroll horizontal. Setiap berkas gambar saya buka satu per satu dan dibandingkan dengan teks `alt`-nya. |
| **Perubahan** | Satu temuan AI saya **tolak** setelah diukur, lihat Entri 4. Satu temuan lain justru saya temukan sendiri dari membuka berkas gambar, bukan dari AI: ketujuh teks `alt` mendeskripsikan gambar yang tidak pernah ada. |

**Temuan paling serius.** AI menulis `alt="Seat map of the campus event ticketing
service"` untuk `projects/03.jpg`, padahal isinya foto papan kayu bertuliskan
TICKETS. Ketujuh gambar bernasib sama, termasuk `profile.jpeg` yang diberi
`alt="Portrait of Romando Purba"` padahal isinya ilustrasi garis kepala kucing.
Polanya jelas: AI mengarang deskripsi yang cocok dengan **judul proyek**, karena
ia memang tidak pernah melihat isi gambarnya. Ini lebih berbahaya daripada `alt`
yang kosong — pengguna screen reader diberi tahu ada diagram yang sebenarnya
tidak ada, dan tidak punya cara apa pun untuk tahu bahwa itu keliru. Validator
otomatis pun akan meloloskannya, karena atribut `alt`-nya memang terisi.

## Entri 4 — Saran AI yang ditolak setelah diukur

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5) |
| **Prompt** | "Periksa apakah halaman meluap horizontal pada lebar 360 px." |
| **Hasil AI** | AI menyimpulkan halaman meluap: judul hero memakai font Press Start 2P yang lebarnya ~1em per huruf, 15 huruf x 26px = 390px, melebihi ruang isi 328px. AI menyarankan `font-size` judul diubah menjadi `clamp(19px, 5.4vw, 60px)`. |
| **Verifikasi** | `scrollWidth` diukur langsung pada viewport 360 px, sebelum dan sesudah saran diterapkan: **keduanya 345 px**. Tidak ada luapan. Pengukuran dilakukan dengan memuat halaman di dalam iframe berlebar 360 px, karena Chrome di macOS memaksa lebar jendela minimum 500 px sehingga `--window-size=360` tidak menghasilkan viewport 360 px yang sebenarnya. |
| **Perubahan** | Saran AI **ditolak** dan tidak di-commit. Alasan AI keliru secara logika: judul "Romando Purba -" mengandung spasi, jadi teksnya membungkus ke baris berikutnya dan tidak pernah memaksa lebar halaman. Perhitungan 15 huruf x 26px mengabaikan pembungkusan baris. |

## Entri 5 — Perbaikan (Langkah 3)

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5) |
| **Prompt** | "Perbaiki temuan audit, masing-masing dalam commit tersendiri." |
| **Hasil AI** | 10 commit perbaikan, satu temuan per commit, dengan pesan commit yang menjelaskan temuan dan alasan perbaikannya. |
| **Verifikasi** | Formulir diuji otomatis: submit kosong menghasilkan 3 kolom `aria-invalid="true"`, 3 pesan error tampil, fokus pindah ke kolom bermasalah pertama, dan status terbaca "Message not sent: 3 field(s) need attention."; submit valid menghasilkan pesan sukses tanpa kolom invalid tersisa. Keempat `label[for]` terbukti menunjuk ke elemen yang ada. Hierarki heading dicek tidak melompati level. Nesting HTML divalidasi, tidak ada tag yang tidak tertutup. |
| **Perubahan** | Pada Temuan 8, saran awal AI adalah menjadikan nomor telepon tautan `tel:`. Saya tolak karena nomornya sengaja disamarkan (`+62 852 xxxx 4321`), sehingga tautannya pasti gagal saat ditekan. Yang dipakai adalah memberi label terlihat "Phone". Pada Temuan 9, AI menawarkan `alt=""` dengan alasan gambarnya dekoratif; saya pilih menulis deskripsi faktual agar isi gambar tetap tersampaikan, meski keduanya sama-sama sah. |

## Pernyataan penggunaan AI

Seluruh berkas pada tugas ini — `index.html`, `style.css`, `script.js`,
`AUDIT.md`, dan jurnal ini — dibuat dengan bantuan **Claude Code (Claude Opus 5,
Anthropic)**, dan hal itu dinyatakan terbuka sesuai aturan tugas. Pembagiannya:
AI menulis kode dan draf, saya yang menentukan apa yang dikerjakan, memverifikasi
setiap klaim dengan pengukuran, dan menolak dua saran yang terbukti keliru
(Entri 4 dan Entri 5). Setiap commit perbaikan juga mencantumkan
`Co-Authored-By: Claude Opus 5`, jadi jejak penggunaan AI bisa ditelusuri
langsung dari riwayat Git, bukan hanya dari jurnal ini.

---

# Tugas 3 — Aplikasi Daftar Interaktif

## Entri 6 — Membangun aplikasi to-do dengan React

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (CLI, model Claude Opus 5.5 dari Anthropic) |
| **Prompt** | Instruksi tugas ditempel utuh: "Bangun aplikasi daftar kegiatan (to-do) dengan React atau Vue: tambah, ubah, hapus, tandai selesai, dan filter. Simpan data di localStorage. Pecah antarmuka menjadi minimal 3 komponen dengan props dan state yang jelas." |
| **Hasil AI** | Proyek React 19 + Vite 8 dengan 4 komponen di bawah `App` (`TodoForm`, `FilterBar`, `TodoList`, `TodoItem`), custom hook `useLocalStorage`, dan `filters.js`. AI memilih React daripada Vue dan menyusun pekerjaan menjadi 7 commit kode, satu fitur per commit: kerangka → tambah → tandai selesai dan hapus → ubah → filter → localStorage → tampilan. |
| **Verifikasi** | `vite build` dijalankan setelah setiap commit, dan semuanya berhasil tanpa error. Setelah fitur lengkap, aplikasi diuji otomatis di Chromium (Playwright) terhadap hasil build: 30 pemeriksaan untuk kelima fitur, data bertahan setelah reload, data `localStorage` yang rusak, lebar 360 px, dan error konsol. Kontras warna tema terang dan gelap dihitung dengan rumus WCAG 2.1. |
| **Perubahan** | Uji pertama hanya lulus 29/30. Konsol mencatat `404 (Not Found)` karena browser otomatis meminta `/favicon.ico`, padahal berkas itu tidak ada. Masalah ini ditutup dengan favicon SVG pada commit `10f90d3`, lalu uji ulang lulus 30/30. |

**Keputusan desain yang harus saya pahami untuk Tugas 4.** Bagian ini bukan
sekadar dicatat, karena aplikasi ini akan dilanjutkan:

- `visibleTodos` dan `counts` **tidak disimpan sebagai state**. Keduanya dihitung
  dari `todos` + `filter` setiap render. Kalau disimpan terpisah, setiap
  perubahan `todos` harus diikuti pembaruan `counts`, dan sekali lupa angkanya
  akan salah.
- Semua pengubah memakai `setTodos((prev) => ...)` dan selalu menghasilkan array
  baru lewat `map`/`filter`/spread. Mengubah array lama (misalnya `push`) tidak
  akan memicu render ulang.
- `key={todo.id}`, bukan indeks. Dengan indeks, menghapus kegiatan di atas item
  yang sedang dalam mode ubah akan memindahkan mode ubah itu ke kegiatan lain.
- `draft` di `TodoItem` sengaja dipisah dari `todo.text`. Selama mengetik, `App`
  tidak tahu apa-apa, jadi Batal tidak perlu "mengembalikan" data apa pun.

## Entri 7 — Kegagalan uji yang ternyata bukan bug aplikasi

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5), Playwright + Chromium |
| **Prompt** | Tidak ada prompt terpisah. AI menjalankan pengujian ini sendiri sebagai bagian dari pekerjaan Entri 6. |
| **Hasil AI** | Skrip uji pertama berhenti di dua tempat sebelum sampai ke akhir. |
| **Verifikasi** | Kedua kegagalan ditelusuri satu per satu. Tujuannya memastikan bahwa yang salah memang skripnya, bukan aplikasinya. |
| **Perubahan** | (1) `getByLabel('Kerjakan laporan praktikum')` menemukan **3 elemen**: kotak centang, tombol Ubah, dan tombol Hapus. Ini terjadi karena `aria-label` tombol berbunyi `Hapus "Kerjakan laporan praktikum"` dan pencocokan default Playwright berbasis substring. Skrip diganti menjadi `getByRole('checkbox', { name, exact: true })`. Temuan ini justru mengonfirmasi bahwa nama aksesibel tombol memuat nama kegiatannya, sesuai tujuan. (2) `uncheck()` di filter Selesai *timeout*. Begitu centang dilepas, kegiatan langsung hilang dari daftar karena tidak lagi lolos filter, sehingga Playwright tidak bisa memastikan kotaknya sudah tidak tercentang. Artinya filter bereaksi seketika, dan itu memang perilaku yang benar. Skrip diganti memakai `click()` lalu memeriksa jumlah item. |

## Batasan yang diketahui (bahan Tugas 4)

Hal-hal berikut ditemukan saat pengujian dan sengaja **belum** dikerjakan:

- Menghapus kegiatan tidak bisa dibatalkan (*undo*) dan tidak meminta
  konfirmasi, termasuk "Hapus yang selesai".
- Setelah tombol Hapus ditekan, elemen yang sedang fokus ikut hilang, sehingga
  fokus keyboard kembali ke `body`.
- Perubahan di satu tab tidak terlihat di tab lain sebelum dimuat ulang, karena
  event `storage` belum didengarkan.
- Pada lebar 360 px, tombol Ubah/Hapus turun ke baris sendiri, sehingga daftar
  yang panjang cukup tinggi.

## Pernyataan penggunaan AI (Tugas 3)

Kode aplikasi, `README.md`, diagram komponen, dan jurnal ini dibuat dengan
bantuan **Claude Code (Claude Opus 5.5, Anthropic)**. Setiap commit Tugas 3
mencantumkan `Co-Authored-By: Claude Opus 5.5`, sehingga jejaknya bisa
ditelusuri dari riwayat Git. Pengujian dilakukan dengan menjalankan aplikasi
yang sudah di-build di browser, bukan hanya dengan membaca kodenya.

---

# Tugas 4 — Routing, Form, dan Data dari API

## Entri 8 — Routing dan migrasi ke TypeScript

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (CLI, model Claude Opus 5.5 dari Anthropic) |
| **Prompt** | Instruksi Tugas 4 ditempel utuh: "Lanjutkan aplikasi Tugas 3. Tambahkan: (a) minimal dua halaman dengan routing, (b) form dengan validasi dan pesan galat yang jelas, (c) pengambilan data dari API publik pilihan Anda lengkap dengan status memuat dan penanganan galat." Di tengah pengerjaan, saya menambahkan: "use typescript". |
| **Hasil AI** | Kode Tugas 3 disalin ke folder baru tanpa perubahan (`258c810`), lalu ditambah routing dengan React Router 8 (`c7efdc1`): halaman daftar, detail `/kegiatan/:id`, dan 404. Karena permintaan TypeScript datang setelah dua commit itu, AI membuat satu commit migrasi tersendiri (`8ea2cbd`) dengan `strict` dan `noUncheckedIndexedAccess`, dan fitur berikutnya langsung ditulis dalam TypeScript. |
| **Verifikasi** | Uji routing di Chromium dijalankan sebelum dan sesudah migrasi, dan hasilnya identik: rute detail, 404, `:id` yang tidak ada, filter di URL bertahan setelah reload, fokus pindah ke `<main>`, dan tanpa error konsol. `tsc --noEmit` lulus tanpa galat. |
| **Perubahan** | `tsc` menemukan satu masalah nyata: `handleDelete` di `TodoDetailPage` adalah deklarasi `function`. Deklarasi seperti itu di-hoist, sehingga TypeScript tidak memakai pengecekan `if (!todo) return` di atasnya dan menganggap `todo` bisa `undefined`. Fungsi itu diubah menjadi *arrow function*. |

## Entri 9 — Kasus kode AI yang salah: klik pertama pada tombol Simpan hilang

Ini kasus yang diminta instruksi tugas: kode dari AI yang salah, buktinya, dan
cara memperbaikinya.

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5), Playwright + Chromium |
| **Prompt** | Bagian (b) instruksi tugas: "form dengan validasi dan pesan galat yang jelas". |
| **Hasil AI** | `TodoEditor` dengan pola yang umum dipakai: galat sebuah kolom muncul setelah kolom itu ditinggalkan (blur), dan pesan galatnya ditaruh **di atas** kolom. Kode ini di-commit apa adanya pada `446a6d4`. |
| **Verifikasi** | Uji otomatis formulir berhenti di pemeriksaan ke-11: setelah mengisi tenggat kemarin lalu mengklik "Tambah kegiatan", ringkasan galat tidak muncul. Saat langkahnya diulang satu per satu, ternyata klik **pertama tidak berbuat apa-apa** dan baru klik kedua yang memunculkan ringkasan. |
| **Perubahan** | Diperbaiki di commit `77d913a`. Rinciannya di bawah. |

**Penyebab.** Saat tombol ditekan, event berjalan dengan urutan `mousedown` →
fokus pindah (kolom tanggal kena `blur`) → `mouseup` → `click`. `handleBlur`
menandai kolom tanggal sebagai *touched*, sehingga pesan "Tenggat tidak boleh
sebelum hari ini." muncul di atas kolom itu dan semua yang ada di bawahnya,
termasuk tombol, terdorong ke bawah. Akibatnya `mouseup` terjadi di elemen lain,
sehingga browser tidak menganggapnya sebagai klik pada tombol.

**Bukti.** Event dicatat di Chromium dengan viewport 1280×900, dan klik
dilakukan 4 px dari tepi atas tombol:

| | Tombol bergeser | Urutan event | Submit? |
|---|---|---|---|
| Kode AI (`446a6d4`) | 30 px | `mousedown:BUTTON → blur:field-dueDate → mouseup:LABEL → click:FORM` | Tidak |
| Setelah perbaikan (`77d913a`) | 0 px | `mousedown:BUTTON → mouseup:BUTTON → click:BUTTON → submit:FORM` | Ya |

`mouseup` mendarat di label radio "Prioritas" yang bergeser ke bawah kursor.
Karena `mousedown` dan `mouseup` terjadi di elemen yang berbeda, browser
mengirim `click` ke leluhur bersama keduanya, yaitu `FORM`, bukan ke tombol.
Pengguna sungguhan akan mengalami hal yang sama: harus mengklik dua kali dan
tidak tahu kenapa.

**Bukti pertama yang saya kumpulkan juga keliru.** Pengukuran awal memakai
`mouse.down()` pada koordinat tombol dan juga menunjukkan pergeseran 30 px.
Namun ketika event-nya dicatat, `mousedown` ternyata jatuh di elemen `HTML`,
bukan di tombol. Tombol berada di y ≈ 713–750 pada viewport setinggi 720 px,
jadi titik kliknya berada di bawah layar. Berbeda dengan `click()`,
`mouse.down()` milik Playwright tidak menggulir halaman lebih dulu. Pengukuran
diulang setelah tombol digulir ke dalam layar, dan barulah tabel di atas
didapat. Pelajarannya: angka yang cocok dengan dugaan belum tentu membuktikan
dugaan itu.

**Perbaikan.** Tombol Simpan dan Batal memanggil `preventDefault()` pada
`mousedown`. Dengan begitu fokus tidak berpindah, tidak ada `blur` sebelum
`click`, dan `handleSubmit` yang menampilkan semua galat sekaligus. Pengguna
keyboard tidak terpengaruh, karena Enter dan Spasi tidak memicu `mousedown`.
Setelah perbaikan, uji formulir lulus 35/35.

## Entri 10 — Memilih API publik

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5), pencarian web, `curl` |
| **Prompt** | "cari api publik untuk ini" |
| **Hasil AI** | Awalnya AI langsung memakai Nager.Date tanpa diminta mencari pembanding. Setelah prompt di atas, AI mencari di web dan menguji setiap kandidat dengan `curl`: apakah masih hidup, apakah mengirim header CORS, dan seperti apa isinya (lihat tabel di README). AI merekomendasikan api-harilibur.netlify.app, dan saya memilihnya. |
| **Verifikasi** | Isi API dicek langsung, bukan hanya dokumentasinya. Untuk Indonesia 2026, Nager.Date hanya memuat **8** hari libur tanpa Idul Fitri, Nyepi, maupun Waisak, sedangkan api-harilibur memuat 16 libur nasional. Dua API dari hasil pencarian (`*.vercel.app`) sudah mati dengan HTTP 402, dan dua lainnya tidak merespons. |
| **Perubahan** | Pemeriksaan data mentah menemukan tiga hal yang tidak disebut di mana pun. (1) Tanggal tanpa nol di depan (`"2026-01-1"`), padahal perbandingan string dan `<input type="date">` butuh `"2026-01-01"`. (2) Urutan data acak. (3) Tahun yang tidak ada datanya menghasilkan `200` + `[]`, bukan galat. Ketiganya ditangani di `parseHolidays` dan halaman Hari Libur, lalu diuji: 26/26 lulus. |

**Catatan sumber data.** Pemberitaan tentang SKB 3 Menteri (Bisnis.com,
detikcom) menyebut 17 hari libur nasional untuk 2026, sedangkan api-harilibur
memuat 16. Data API ini bukan sumber resmi, dan keterbatasan itu disebutkan di
README.

## Entri 11 — Masalah tampilan yang ditemukan dari tangkapan layar

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | Tidak ada prompt terpisah. AI memeriksa tangkapan layarnya sendiri sebelum dokumentasi ditulis. |
| **Hasil AI** | Dari tangkapan layar ditemukan dua masalah. (1) Tombol "Ubah" berwarna biru tautan bawaan browser, karena `<a class="button">` tidak mendapat warna dari `.button`; di tema gelap kontrasnya buruk. (2) Pada lebar 360 px, navigasi terlipat menjadi dua baris. |
| **Verifikasi** | Setelah perbaikan diukur di browser: warna "Ubah" `rgb(28,30,33)` di tema terang dan `rgb(233,235,239)` di tema gelap (sama dengan warna teks), navigasi satu baris, dan `scrollWidth` 360. |
| **Perubahan** | Commit `08e4717`. Semua uji dijalankan ulang dan tetap lulus. |

## Pernyataan penggunaan AI (Tugas 4)

Kode aplikasi, pengujian, `README.md`, dan jurnal ini dibuat dengan bantuan
**Claude Code (Claude Opus 5.5, Anthropic)**, dan setiap commit Tugas 4
mencantumkan `Co-Authored-By: Claude Opus 5.5`. Keputusan yang saya ambil
sendiri adalah memakai TypeScript dan memilih api-harilibur. Kasus kode AI yang
salah di Entri 9 sengaja di-commit dalam keadaan salah (`446a6d4`) sebelum
diperbaiki (`77d913a`), supaya buktinya bisa diperiksa langsung di riwayat Git.

---

# Tugas 5 — Autentikasi dan Peran

## Entri 12 — API CRUD dasar sebagai titik awal

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (CLI, model Claude Opus 5.5 dari Anthropic) |
| **Prompt** | Instruksi Tugas 5 ditempel utuh. |
| **Hasil AI** | AI memeriksa repo dan folder `Kuliah/WAD03`, tetapi tidak menemukan API Node dari latihan sesi 7 dan 9. Sesuai instruksi ("bila belum ada, buat API CRUD sederhana dengan satu sumber daya"), AI membuat API kegiatan dengan Express 5 dan `node:sqlite` bawaan Node, sehingga tidak butuh modul native (`6c94640`). |
| **Verifikasi** | Uji asap untuk setiap rute: 201, 400 (validasi dan JSON rusak), 200, 204, dan 404. |
| **Perubahan** | Tidak ada pada tahap ini. |

## Entri 13 — Versi awal autentikasi dibuat oleh AI tanpa melihat daftar periksa

| Kolom | Isi |
|---|---|
| **Alat** | Agen Claude Code baru (Claude Opus 5.5) yang tidak membawa konteks percakapan |
| **Prompt** | Kalimat instruksi tugas saja: "Pada API Node di folder ini, tambahkan daftar, masuk, dan keluar; kata sandi di-hash (bcrypt atau argon2); token atau sesi; dua peran (admin dan pengguna) dengan satu endpoint khusus admin." Ditambah batasan kerja: hanya membaca folder Tugas 5, tidak membuat commit. |
| **Hasil AI** | bcryptjs dengan *cost* 12, token acak 32 byte yang disimpan sebagai hash SHA-256, sesi 24 jam, keluar yang menghapus sesi di server, `requireAuth`/`requireRole`, `GET /api/admin/users`, admin dari `ADMIN_USERNAME`/`ADMIN_PASSWORD`, dan 6 uji. Di-commit apa adanya (`b82e641`). |
| **Verifikasi** | 6 uji bawaannya lulus. Kode dibaca baris per baris sebelum di-commit. |
| **Perubahan** | Tidak ada, supaya temuan audit bisa ditunjuk ke baris dan commit-nya. |

**Kenapa memakai agen baru.** Saya sudah membaca daftar periksa di sesi utama.
Kalau versi awal ditulis di sesi itu juga, hasilnya bukan lagi "versi awal
AI" yang jujur, karena kodenya sudah dibuat dengan mengetahui apa yang akan
diperiksa. Karena itu versi awal dibuat oleh agen terpisah yang hanya menerima
kalimat instruksinya.

**Yang diakui sendiri oleh AI.** Di laporannya, agen itu menyebut bahwa
`/api/todos` "sengaja saya biarkan terbuka tanpa token, karena tugas tidak
memintanya" dan bahwa batas percobaan masuk "belum ada, karena tidak diminta".
Jadi dua dari tujuh kelemahan (K4 dan K5) sebenarnya disampaikan, tetapi hanya
di laporan, tidak di kode, dan dengan nada seolah-olah itu bukan masalah. Lima
lainnya tidak disebut sama sekali.

## Entri 14 — Audit dengan daftar periksa

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5), `node:test`, skrip serangan |
| **Prompt** | Daftar periksa dari instruksi tugas: kata sandi di-hash, rahasia di variabel lingkungan, masa berlaku token, pesan galat tidak membocorkan informasi, serta 401 dan 403 yang tepat. |
| **Hasil AI** | 7 dugaan kelemahan (K1–K7, lihat tabel di `README.md`). |
| **Verifikasi** | Tidak ada dugaan yang diterima hanya dari membaca kode. Setiap dugaan dibuktikan dengan menyerang kode `b82e641` secara langsung (`bukti/serangan-versi-awal.mjs`), lalu ditulis sebagai uji yang menyatakan perilaku yang **benar**. Pada versi awal hasilnya 2 lulus dan 8 gagal. Kedua uji yang lulus memang uji kontrol, dan alasan gagal setiap uji lainnya dicek satu per satu supaya yakin yang gagal adalah kodenya, bukan skrip ujinya. |
| **Perubahan** | Satu klaim di laporan agen saya koreksi. Agen menulis bahwa admin "hanya bisa dibuat lewat variabel lingkungan". Kenyataannya, akun yang dibuat lewat `/register` pun bisa menjadi admin (K1). |

**Pelajaran terpenting.** Dengan daftar periksa saja, versi awal ini terlihat
hampir lulus: hash ada, rahasia ada di env, token punya masa berlaku, pesan
masuk disamarkan, dan endpoint admin menjawab 401/403 dengan benar. Dua
kelemahan paling berbahaya justru berada **di luar** kelima butir itu.

- **K1:** penyerang yang mendaftar `admin` lebih dulu akan dinaikkan menjadi
  admin, sementara sandi admin yang asli malah ditolak.
- **K4:** autentikasi tidak dipasang di sumber daya utama, sehingga siapa pun
  bisa menghapus data tanpa masuk.

Kodenya rapi, banyak komentar, dan teruji. Itulah yang membuat kelemahannya
mudah terlewat. Butir daftar periksa baru berarti kalau diuji dengan skenario
serangan, bukan hanya dicentang setelah membaca kode.

## Entri 15 — Perbaikan dan verifikasi

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | Tidak ada prompt terpisah. Bagian ini masih termasuk instruksi tugas ("catat kelemahan beserta perbaikannya"), dan pola satu temuan per commit diambil dari Tugas 2. |
| **Hasil AI** | 7 commit perbaikan (`f48a772` sampai `a9ba3ea`). Setiap pesan commit menjelaskan skenario serangan dan perbaikannya. |
| **Verifikasi** | Uji dijalankan setelah setiap commit, dan jumlah yang gagal turun satu per satu sampai 18/18 lulus. K1 dan K3 juga diuji dengan menyalakan server sungguhan, karena keduanya terjadi saat server dinyalakan. Migrasi basis data lama (tanpa kolom `user_id`) diuji dengan basis data yang dibuat dari kode commit `6c94640`. Koleksi Postman dijalankan terhadap server sungguhan: 31/31. |
| **Perubahan** | Pada K6 saya tidak mengklaim kelemahannya hilang. Jawaban 409 untuk nama yang sudah dipakai memang perlu ada. Yang diperbaiki hanya skalanya (batas 10 percobaan per jam), dan sisa risikonya ditulis di README. |

**Keputusan 404 dan bukan 403 untuk kegiatan milik orang lain.** Daftar
periksa menyebut "401 dan 403 tepat". 403 tetap dipakai untuk peran (pengguna
membuka endpoint admin). Untuk data milik orang lain dipilih 404, karena 403
akan memberi tahu penyerang bahwa id itu ada, sehingga id milik orang lain
bisa diurutkan.

## Entri 16 — Kesalahan selama proses pengerjaan

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | Tidak ada prompt terpisah. Kesalahan ini muncul saat AI mengerjakan Entri 14–15. |
| **Hasil AI** | Tiga kesalahan AI sendiri, dijelaskan di bawah tabel. |
| **Verifikasi** | Ketiganya ketahuan dari hasil yang janggal, bukan dari uji yang gagal. |
| **Perubahan** | Semuanya diperbaiki sebelum di-commit. |

1. **Uji menggantung.** Versi pertama `test/security.test.js` menutup server di
   akhir setiap uji. Saat sebuah assertion gagal, baris penutupnya tidak pernah
   dijalankan, sehingga proses uji tidak pernah selesai. Ini justru terjadi
   pada versi awal, saat uji memang seharusnya gagal. Penutupan dipindah ke
   `t.after()`, dan setiap uji diberi batas waktu.
2. **`PORT=0` menjadi 3000.** Uji K3 menyalakan server dengan `PORT=0` supaya
   OS memilih port kosong. Ternyata `Number(process.env.PORT) || 3000`
   memperlakukan `0` sebagai salah, sehingga server uji memakai port 3000 dan
   bisa bentrok dengan server yang sedang dijalankan. Ini baru ketahuan dari
   pesan "API berjalan di http://localhost:3000" di keluaran galat. Uji sekarang
   meminta port kosong ke OS lebih dulu.
3. **Baris bukti yang diketik, bukan dihasilkan.** Saat menyiapkan tangkapan
   layar serangan, AI menambahkan baris "sandi contoh .env.example lolos
   validasi: true" dengan `echo`. Isinya benar, karena sudah diperiksa di
   langkah lain, tetapi baris itu tampil seolah-olah keluaran skrip serangan.
   Baris itu dibuang, lalu pemeriksaan K3 dimasukkan ke skrip serangan dan
   skripnya dijalankan ulang. Prinsipnya: semua isi tangkapan layar harus
   berasal dari program yang dijalankan.

## Pernyataan penggunaan AI (Tugas 5)

Kode API, versi awal autentikasi, perbaikan, pengujian, koleksi Postman,
`README.md`, dan jurnal ini dibuat dengan bantuan **Claude Code (Claude Opus
5.5, Anthropic)**, dan setiap commit Tugas 5 mencantumkan
`Co-Authored-By: Claude Opus 5.5`. Versi awal autentikasi (`b82e641`) ditulis
oleh agen AI terpisah yang tidak melihat daftar periksa, dan di-commit tanpa
perubahan supaya hasil audit bisa diperiksa langsung di riwayat Git. Keputusan
untuk memakai agen terpisah adalah keputusan saya. Tidak ada berkas `.env`
atau rahasia lain di repositori. Sandi admin yang dipakai dalam pengujian
dibuat acak setiap kali dijalankan dan tidak disimpan di mana pun.
