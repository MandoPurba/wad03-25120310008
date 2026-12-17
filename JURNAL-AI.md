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

---

# Tugas 5 — Pengembangan lanjutan (prompt 1–5)

Setelah PDF pertama dibuat (`9729c06`), API dikembangkan lagi dengan lima
prompt. Prompt-prompt itu ditulis di bawah ini apa adanya.

## Entri 17 — Prompt 1: "ganti ke typescript"

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "ganti ke typescript" |
| **Hasil AI** | Semua berkas dipindah ke `.ts` dengan `git mv` supaya riwayatnya tetap tersambung. Node 26 menjalankan `.ts` langsung (*type stripping*), sehingga tidak ada langkah build; `tsc` dengan `strict`, `noUncheckedIndexedAccess`, dan `erasableSyntaxOnly` dipakai hanya untuk memeriksa tipe. Ditambah `src/types.ts` dan helper uji bersama `test/helpers.ts` (`2459dc1`). |
| **Verifikasi** | `tsc` 0 galat, 18/18 uji, dan koleksi 31/31, sama seperti sebelum migrasi. |
| **Perubahan** | Setelah migrasi, jumlah uji tiba-tiba menjadi **19**. Penyebabnya, `node --test` menjalankan semua berkas di folder `test/`, termasuk `helpers.ts`. Skrip `npm test` dibatasi ke `test/**/*.test.ts`. |

## Entri 18 — Prompt 2: "tambahkan jwt"

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "tambahkan jwt" |
| **Hasil AI** | Token acak diganti JWT HS256 dengan pustaka `jose` (`7b0c9cc`). |
| **Verifikasi** | 9 uji baru di `test/integration/jwt.test.ts` mencoba memalsukan token secara langsung: `alg: none`, kunci lain, klaim `role` yang diubah menjadi admin, token kedaluwarsa dengan tanda tangan sah, `jti` yang tidak tercatat, token setelah keluar, perubahan peran di basis data, dan server dengan `JWT_SECRET` yang lemah. Migrasi tabel `sessions` lama juga diuji. |
| **Perubahan** | Lihat di bawah tabel. |

Prompt ini pendek, tetapi menyentuh tiga butir daftar periksa sekaligus.
Karena itu keputusannya dibuat dengan mengingat temuan audit:

- **Rahasia di env:** tidak ada `JWT_SECRET` cadangan di kode, misalnya
  `process.env.JWT_SECRET || 'secret'`. Pola ini sangat umum di contoh JWT, dan
  itu sama saja dengan menaruh kunci di repositori. Server menolak menyala
  kalau kunci kosong, kurang dari 32 karakter, atau berupa nilai contoh.
- **Masa berlaku:** diubah dari 24 jam menjadi **1 jam**. Ini keputusan AI,
  bukan permintaan. Alasannya, JWT adalah token pembawa yang isinya bisa dibaca
  siapa pun, jadi masa berlakunya sebaiknya pendek.
- **Keluar tetap bekerja:** JWT tidak bisa ditarik kembali. Kalau `jti` tidak
  dicatat di server, keluar hanya menghapus token di sisi klien, dan
  perbaikan K2 (rotasi sandi admin mencabut sesi) akan ikut rusak.
- **Peran dari basis data:** klaim `role` di token tidak dipakai untuk
  otorisasi. Uji membuktikan bahwa token yang klaim `role`-nya diubah
  menjadi admin tetap ditolak.

## Entri 19 — Prompt 3: middleware, otorisasi, dan data per pengguna

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "buat midleware & authorizatinnya & enpoint yang di akses user menampilkan data user masing masing" |
| **Hasil AI** | `src/middleware/auth.ts` berisi `authenticate` (401), `authorize(...roles)` (403), dan `authorizeSelfOrAdmin` (403). Endpoint baru `GET /api/users/me` (profil, ringkasan, dan kegiatan milik sendiri) serta `GET /api/users/:id` (pemilik atau admin) (`7e69375`). |
| **Verifikasi** | 6 uji di `test/integration/users.test.ts`: budi dan cici masing-masing hanya melihat datanya sendiri, tidak ada sandi di respons, budi membuka id cici mendapat 403, admin boleh membuka siapa pun, dan admin mendapat 404 untuk id yang tidak ada. |
| **Perubahan** | Lihat di bawah tabel. |

Ada dua keputusan desain yang perlu dicatat:

1. `/api/users/me` sama sekali tidak menerima id dari klien, karena yang
   ditampilkan selalu `req.user`. Endpoint seperti ini tidak bisa diakali
   dengan mengganti id.
2. Pada `/api/users/:id`, pengguna biasa mendapat 403 **yang identik** untuk id
   milik orang lain maupun id yang tidak ada. Keputusannya diambil dari URL
   sebelum basis data dibaca. Kalau middleware lebih dulu mencari pengguna
   lalu menjawab 404 atau 403, perbedaan itu bisa dipakai untuk menebak id
   mana yang terdaftar (pola yang sama dengan K6).

## Entri 20 — Prompt 4: "buatkan user 2 untuk testing di seeder"

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "buatkan user 2 untuk testing di seeder" |
| **Hasil AI** | `npm run seed` membuat akun budi dan cici (peran `pengguna`), masing-masing dengan beberapa kegiatan (`f5f4d43`). |
| **Verifikasi** | 5 uji di `test/integration/seed.test.ts`: kedua akun bisa masuk dengan sandi yang dicetak, masing-masing hanya melihat kegiatannya sendiri, sandi tersimpan sebagai hash bcrypt, seeder bisa dijalankan ulang tanpa menggandakan data, akun yang sudah ada tidak diubah, dan seeder menolak `NODE_ENV=production`. |
| **Perubahan** | Seeder sengaja **tidak** memakai sandi tetap seperti `budi123`, walaupun itu yang paling praktis untuk pengujian. Sandi yang tertulis di kode sama dengan K3: sandi yang diketahui semua orang. Sebagai gantinya, sandi diambil dari `SEED_PASSWORD` di `.env`, atau dibuat acak dan dicetak sekali di terminal. Akun yang sudah ada dilewati tanpa diubah perannya (pelajaran K1). |

## Entri 21 — Prompt 5: "structure folder harus rapi agar lebih mudah untuk di baca"

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "structure folder harus rapi agar lebih mudah untuk di baca" (dikirim saat prompt 4 masih dikerjakan) |
| **Hasil AI** | Struktur berlapis dibuat: `config`, `db`, `middleware`, `routes`, `services`, `validators`, dan `utils`. Uji dibagi menjadi `unit`, `integration`, dan `security`, sedangkan bukti dibagi menjadi `postman`, `skrip`, dan `hasil`. Semua dipindah dengan `git mv` (`92c201e`). |
| **Verifikasi** | `tsc` 0 galat, 38/38 uji, dan koleksi 38/38. Arah import diperiksa: tidak ada lapisan bawah yang meng-import lapisan di atasnya. Tidak ada rujukan ke nama berkas lama yang tersisa. |
| **Perubahan** | Masalah utama sebelumnya: ada **tiga berkas bernama `auth.ts`** dengan isi berbeda, dan `src/auth.ts` mencampur bcrypt, validasi, sesi, serta pembuatan admin. Isi fungsi tidak diubah, hanya dipindah. Satu-satunya perubahan perilaku adalah `authenticate` kini dipasang sekali per prefiks di `app.ts`. |

## Entri 22 — Kesalahan yang terulang

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | Tidak ada prompt terpisah. |
| **Hasil AI** | Saat menyiapkan tangkapan layar versi akhir, AI kembali menulis baris yang tidak berasal dari program. |
| **Verifikasi** | Ketahuan saat transkrip diperiksa ulang sebelum dirender. |
| **Perubahan** | Dibuat ulang dari perintah yang benar-benar dijalankan. |

Kesalahan yang sama dengan Entri 16 nomor 3 terjadi lagi:

1. Baris "(tsc: 0 galat)" diketik dengan `echo`, padahal `tsc` tidak mencetak
   apa pun kalau berhasil. Tangkapan layar sekarang menampilkan perintah
   `npx tsc && echo "tsc: 0 galat"` apa adanya, sehingga baris itu memang hasil
   dari perintah tersebut.
2. Label `$ npm run seed` dipasang pada perintah yang sebenarnya adalah
   `DB_PATH=<sementara> node src/db/seed.ts`. Labelnya diganti dengan perintah
   yang benar-benar dijalankan.

Dicatat di sini karena kesalahan ini terulang meskipun aturannya sudah ditulis
di Entri 16. Ternyata menulis aturan saja tidak cukup; transkrip tetap harus
diperiksa setiap kali sebelum dijadikan bukti.

## Pernyataan penggunaan AI (pengembangan lanjutan)

Kelima prompt di atas ditulis oleh saya, dan seluruh kode, uji, serta
dokumentasinya dikerjakan dengan **Claude Code (Claude Opus 5.5, Anthropic)**.
Setiap commit mencantumkan `Co-Authored-By: Claude Opus 5.5` dan menyertakan
prompt aslinya di pesan commit. Keputusan yang diambil AI tanpa diminta
(masa berlaku token 1 jam, sandi seeder yang tidak tertulis di kode, dan 403
yang diputuskan sebelum basis data dibaca) dicatat di Entri 18–20 beserta
alasannya.

---

# Tugas 6 — Pengujian Otomatis dan Uji Bug Sengaja

API Tugas 5 disalin ke folder baru lalu diuji. Semua prompt di bawah ini
ditulis apa adanya. Rencana kerja dibahas lebih dulu sebelum dikerjakan
(prompt pertama saya: "jangan langsung kerjakan").

## Entri 23 — Menyalin API dari Tugas 5

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "mulai pindahkan dulu api dari tugas 5" |
| **Hasil AI** | `src/`, `test/`, dan berkas konfigurasi disalin ke `Tugas 6 - Pengujian Otomatis dan Uji Bug Sengaja/`. Bukti, tangkapan layar, PDF, dan README Tugas 5 tidak ikut. Nama `tugas5` diganti `tugas6` (nama paket, issuer/audience JWT), dan skrip `npm run bukti` yang merujuk koleksi Postman Tugas 5 dihapus (`bbb3c99`). |
| **Verifikasi** | `tsc` 0 galat dan 38/38 tes lulus di folder baru. Folder Tugas 5 tidak berubah. |
| **Perubahan** | Tidak ada. |

## Entri 24 — Mengganti domain todo menjadi anggaran & pengeluaran

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "ganti jenis api nya jangan todo. soalnya di sini sangat sulit membuat function unit testnya. dari yang saya baca api ini route langsung ke query db. buatkan api yang ada perhitungannya agar ada function yang benar benar ada unit testnya" |
| **Hasil AI** | AI menawarkan empat domain (nilai & IPK, kasir, cicilan, anggaran). Saya memilih **anggaran & pengeluaran**. Kode dipisah menjadi tiga lapis: `services/anggaran.ts` (perhitungan murni: sisa, persen, status aman/waspada/lewat, jumlah hari, ringkasan bulanan), `validators/keuangan.ts` (validasi murni), dan `repositories/keuangan.ts` (semua SQL). Rute hanya menyambungkan ketiganya. Auth, peran, dan seeder dari Tugas 5 tetap dipakai (`15ee798`). |
| **Verifikasi** | 38 tes lama dipindahkan ke domain baru dan lulus. Endpoint dicoba langsung dengan data seeder: makan 83% → waspada, transportasi 38% → aman, hiburan 125% → lewat, pendidikan → tanpa-anggaran, admin bisa membuka ringkasan cici, budi mendapat 403. |
| **Perubahan** | Lihat di bawah tabel. |

Pengamatan saya bahwa rute todo langsung menulis SQL adalah alasan
perubahan ini: hampir tidak ada fungsi yang bisa dites tanpa server dan basis
data. Setelah dipisah, fungsi hitung bisa dipanggil langsung di tes unit.

Temuan saat membuat validator baru: `Date.parse('2026-02-30')` di Node
**menghasilkan tanggal valid** (2 Maret), bukan `NaN`. Validator tanggal
Tugas 5 memakai `Date.parse`, jadi selama ini tanggal 30 Februari lolos.
Validator baru membandingkan ulang tahun, bulan, dan hari setelah tanggal
dibuat. Saya cek sendiri di terminal sebelum mempercayainya.

Satu tes lama sempat gagal setelah migrasi: tes seeder membandingkan daftar
pengeluaran dengan urutan data seed, padahal API mengurutkan menurut tanggal.
Yang salah tesnya, bukan API, jadi urutan yang diharapkan diperbaiki.

## Entri 25 — Langkah 1: menulis tes

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "commit dulu & Tulis minimal 8 tes untuk API: tes unit untuk fungsi validasi dan tes integrasi untuk endpoint." |
| **Hasil AI** | 93 tes baru: `test/unit/validasi.test.ts` (43), `test/unit/anggaran.test.ts` (27), dan `test/integration/keuangan.test.ts` (23). Kemudian ditambah 2 tes galat umum (404 dan 413), sehingga totalnya 95 tes baru dan 133 tes keseluruhan (`2275400`). |
| **Verifikasi** | Semua lulus. Banyak kasus sengaja diambil tepat di batas: 799.999 / 800.000 / 1.000.000 / 1.000.001 dari batas 1.000.000, username 2/3/30/31 karakter, sandi 72/74 byte dengan karakter `é`, 29 Februari 2026/2028/1900/2000. |
| **Perubahan** | Lihat di bawah tabel. |

Ada empat hal yang perlu dicatat:

1. **Klaim AI yang tidak terbukti.** Komentar di `anggaran.ts` menyebut
   perbandingan memakai perkalian bilangan bulat "supaya 80% tepat tidak
   meleset menjadi 79,999...% karena pembulatan". Sebelum menulis tes untuk
   klaim itu, AI mencari contohnya dan **tidak menemukan satu pun**, termasuk
   dari 2 juta angka acak. Komentarnya diganti dengan alasan yang benar dan
   sudah dicek: status tidak boleh dihitung dari persen yang sudah dibulatkan,
   karena 799.960 dari 1.000.000 (79,996%) ditampilkan `80` tetapi statusnya
   tetap aman. Kasus ini dijadikan tes.
2. **Assertion yang salah ditulis AI.** Di tes ringkasan, AI sempat menulis
   status total `'lewat'` dengan komentar yang ragu-ragu, padahal 900.000 dari
   1.000.000 = 90% (waspada). Diperbaiki sebelum tes dijalankan.
3. **Tes flaky warisan Tugas 5.** Satu jalan tes gagal karena server menjawab
   teks `not found`, padahal API ini selalu menjawab JSON. Setelah diulang,
   tes gagal 1 dari 5 kali. Penyebabnya: helper menyalakan server dengan
   `listen(0)` (semua alamat), sedangkan tes memanggil `127.0.0.1`. Aplikasi
   lain di Mac (VS Code, DataGrip, Figma) mendengarkan di port acak
   127.0.0.1, sehingga sesekali permintaan tes nyasar ke aplikasi itu. Server
   tes kini dinyalakan khusus di `127.0.0.1`; setelah itu 10 dari 10 jalan
   lulus.
4. **Cakupan.** `npm run test:cakupan` menunjukkan `services/anggaran.ts`,
   `validators/keuangan.ts`, dan `validators/credentials.ts` tercakup 100%
   (baris, cabang, fungsi). Laporan itu juga menunjukkan jalur 404 dan 413 di
   `errorHandler.ts` belum pernah dites, jadi dua tes ditambahkan.

## Entri 26 — Merapikan komentar

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | "commit dulu & lanjut sisipkan 3 bug sengaja & hilangkan semua komentar panjang di code cukup online comentar menberikan ntuk apa funsi ini." |
| **Hasil AI** | Semua komentar blok, komentar kepala berkas, komentar di ujung baris, dan komentar SQL di skema dihapus dengan skrip, lalu setiap fungsi diberi satu baris `/** ... */` yang menyebut kegunaannya (`ca3cda7`). |
| **Verifikasi** | Sebelum dijalankan, skrip diperiksa agar tidak memotong string berisi `//` (dua URL `http://`). Setelah dijalankan, `git diff` diperiksa: baris yang berubah (bukan dihapus) hanya kode yang kehilangan komentar di ujungnya. `tsc` 0 galat, semua tes lulus. |
| **Perubahan** | Tidak ada. |

## Entri 27 — Langkah 2: tiga bug sengaja

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | (prompt yang sama dengan Entri 26) |
| **Hasil AI** | `npm run bukti:bug` (`bukti/skrip/uji-bug.ts`) menyisipkan setiap bug dengan mengganti teks di kode, menjalankan tes, menyimpan keluarannya ke `bukti/hasil/`, lalu memulihkan berkasnya, juga saat galat atau Ctrl+C. Bug tidak pernah di-commit. Setiap bug diuji dua kali: terhadap 38 tes lama (warisan Tugas 5) dan terhadap tes lengkap (`151d2c9`). |
| **Verifikasi** | Lihat tabel di bawah. Setelah setiap bug, `git status` menunjukkan `src/` tidak berubah. |
| **Perubahan** | Lihat di bawah tabel. |

| Bug | Jenis | 38 tes lama | Tes lengkap |
|---|---|---|---|
| 1. `>=` → `>` di ambang waspada (`statusAnggaran`) | mengganti operator | **lolos** (38/38 lulus) | tertangkap 3 tes |
| 2. `roles.includes(...)` dihapus dari `authorize()` | menghapus cek peran | tertangkap 3 tes | tertangkap 4 tes |
| 3. `POST /api/pengeluaran` menjawab 200, bukan 201 | mengubah kode status | tertangkap 1 tes | tertangkap 2 tes |

Bug 1 lolos dari tes lama karena tidak satu pun tes lama memeriksa nilai
tepat di 80%. Bug itu tertangkap oleh tes batas yang ditulis di Langkah 1:
unit "800.000 dari 1.000.000 → waspada", unit `ringkasBulanan` lengkap, dan
integrasi "tepat 80% → waspada". Ini sesuai instruksi "bila ada bug yang lolos,
tambahkan tes sampai tertangkap". Yang perlu jujur saya catat: tes-tes itu
ditulis sebelum bug disisipkan, karena memang dirancang untuk batas. Perbandingan
dengan 38 tes lama menunjukkan bahwa tanpa tes batas itu, bug 1 tidak akan
ketahuan.

## Entri 28 — Gangguan selama pengerjaan

| Kolom | Isi |
|---|---|
| **Alat** | Claude Code (Claude Opus 5.5) |
| **Prompt** | Tidak ada prompt terpisah. |
| **Hasil AI** | Satu gangguan dari lingkungan (Mac tertidur) dan satu kesalahan kata dari AI. Keduanya ketahuan sebelum hasilnya dipakai sebagai bukti. |
| **Verifikasi** | Keluaran setiap jalan tes diperiksa (jumlah tes, gagal, dibatalkan, durasi) sebelum dijadikan bukti. |
| **Perubahan** | Lihat di bawah tabel. |

1. **Mac tertidur di tengah tes.** Saat `npm run bukti:bug` dijalankan ulang,
   dua jalan tes butuh 250 dan 305 detik (biasanya ~30 detik), dan
   masing-masing punya satu tes `timed out after 30000ms`. Satu tes yang macet
   ada di `keuangan.test.ts`, satunya lagi di K3 yang berjalan di proses lain,
   dan keduanya macet hampir sama lama (~274 detik). Log daya macOS
   (`pmset -g log`) menunjukkan Mac masuk *Idle Sleep* 220 detik pada 19:51:52
   dan *Maintenance Sleep* 275 detik pada 19:56:17, karena memakai baterai
   dengan layar mati. Durasinya cocok persis. Bukti dijalankan ulang dengan
   `caffeinate -i` agar Mac tidak tidur, dan hasil yang rusak ditimpa.
2. **Kata yang menyesatkan di ringkasan.** Versi pertama `ringkasan-bug.md`
   menulis "semua lulus, bug LOLOS" pada bagian *sebelum* bug disisipkan,
   padahal saat itu tidak ada bug. Fungsi ringkasan diberi penanda apakah ada
   bug yang sedang disisipkan.

## Pernyataan penggunaan AI (Tugas 6)

Prompt di atas ditulis oleh saya, dan kode, tes, skrip bukti, serta
dokumentasinya dikerjakan dengan **Claude Code (Claude Opus 5.5, Anthropic)**.
Setiap commit mencantumkan `Co-Authored-By: Claude Opus 5.5`. Keputusan yang
saya ambil sendiri: mengganti domain karena rute todo sulit dites unit, memilih
domain anggaran, menyetujui ketiga bug, dan meminta komentar dirapikan. Klaim
AI yang ternyata keliru (pembulatan desimal, assertion `'lewat'`, kata "bug
LOLOS") dicatat di Entri 25 dan 28.
