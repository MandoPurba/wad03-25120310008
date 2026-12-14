# Tugas 5 — Autentikasi dan Peran

**Nama:** Romando Purba
**NIM:** 25120310008
**Kerangka:** Node.js 26 + Express 5.3.0 + SQLite (`node:sqlite` bawaan Node) + bcryptjs 3.0.3

API kegiatan (to-do) dengan daftar, masuk, keluar, sandi yang di-hash dengan
bcrypt, token sesi yang punya masa berlaku, dan dua peran (`admin` dan
`pengguna`) dengan satu endpoint khusus admin.

Repo ini belum punya API Node dari latihan sesi 7 dan 9, jadi API CRUD
sederhana dibuat lebih dulu dengan satu sumber daya, yaitu kegiatan
(`6c94640`). Versi awal autentikasi kemudian dibuat oleh AI dan di-commit
**apa adanya** (`b82e641`), lalu diaudit dengan daftar periksa. Ada 7
kelemahan yang ditemukan, dan masing-masing diperbaiki dalam commit
tersendiri.

## Menjalankan

```bash
cd "Tugas 5 - Autentikasi dan Peran"
npm install
cp .env.example .env    # lalu isi ADMIN_PASSWORD (minimal 12 karakter)
npm start               # http://localhost:3000
npm test                # 18 uji: auth, pembatas, dan regresi K1–K7
npm run bukti           # menjalankan koleksi Postman terhadap server sungguhan
```

`.env` tidak di-commit (sudah ada di `.gitignore`). Sandi acak bisa dibuat
dengan:

```bash
node -e "console.log(require('node:crypto').randomBytes(18).toString('base64url'))"
```

## Endpoint

| Metode | Path | Akses | Jawaban |
|---|---|---|---|
| GET | `/api/health` | publik | 200 |
| POST | `/api/auth/register` | publik | 201; 400 data tidak valid; 409 nama sudah dipakai; 429 terlalu sering |
| POST | `/api/auth/login` | publik | 200 `{token, tokenType, expiresAt, user}`; 401; 429 + `Retry-After` |
| POST | `/api/auth/logout` | masuk | 204, sesi dihapus di server |
| GET | `/api/auth/me` | masuk | 200 data diri sendiri |
| GET | `/api/todos` | masuk | 200 kegiatan **milik sendiri** |
| POST | `/api/todos` | masuk | 201; 400 |
| GET, PATCH, DELETE | `/api/todos/:id` | masuk, pemilik | 200/204; 404 bila bukan milik sendiri |
| GET | `/api/admin/users` | **khusus admin** | 200; 401 tanpa token; 403 untuk peran pengguna |

Token dikirim dalam header `Authorization: Bearer <token>`.

## Cara kerja autentikasi

| Bagian | Keputusan |
|---|---|
| Sandi | bcrypt dengan *cost* 12. Panjangnya 8 karakter sampai 72 byte (batas bcrypt), dan pembatasan ini berlaku saat daftar **dan** saat masuk. Hash tidak pernah ikut terkirim dalam respons. |
| Token | 32 byte acak (`crypto.randomBytes`). Di tabel `sessions` hanya tersimpan hash SHA-256-nya, sehingga bocornya berkas basis data tidak langsung membocorkan sesi yang aktif. |
| Masa berlaku | 24 jam sejak masuk dan diperiksa di server pada setiap permintaan. Keluar menghapus sesi saat itu juga, jadi token lama langsung ditolak. |
| Peran | Dibaca dari tabel `users` pada setiap permintaan, bukan dari isi token, sehingga perubahan peran langsung berlaku. Pendaftaran selalu menghasilkan `pengguna`, dan isian `role` dari klien diabaikan. Admin hanya dibuat dari `ADMIN_USERNAME`/`ADMIN_PASSWORD`. |
| 401 / 403 / 404 | **401** + `WWW-Authenticate: Bearer`: tidak ada token, token tidak sah, atau sudah kedaluwarsa. **403**: identitas jelas, tetapi perannya tidak cukup (pengguna membuka endpoint admin). **404**: kegiatan milik orang lain, supaya keberadaan id milik orang lain tidak terbocorkan. |
| Pesan galat | Nama salah dan sandi salah mendapat pesan yang sama dan waktu respons yang sama (bcrypt tetap dijalankan pada hash pengganti). Galat 500 tidak menyertakan detail. |

Token acak dipilih (bukan JWT) karena keluar bisa langsung mencabut sesi tanpa
perlu daftar hitam, dan tidak ada kunci penandatangan yang harus dijaga.

## Riwayat commit

| Commit | Isi |
|---|---|
| `6c94640` | API CRUD kegiatan dengan Express dan SQLite (tanpa auth) |
| `b82e641` | **Versi awal autentikasi dari AI, apa adanya** |
| `73dc001` | Uji regresi K1–K7. Pada versi awal: 2 lulus, 8 gagal |
| `f48a772` | Perbaikan K4 — `/api/todos` wajib masuk dan hanya milik sendiri |
| `c7c0310` | Perbaikan K1 — akun yang sudah ada tidak dinaikkan menjadi admin |
| `0af8637` | Perbaikan K2 — `ADMIN_PASSWORD` yang diganti benar-benar berlaku |
| `3011f6f` | Perbaikan K3 — tolak sandi admin contoh dari `.env.example` |
| `ea72afa` | Perbaikan K5 — batasi percobaan masuk |
| `eead41f` | Perbaikan K6 — batasi pendaftaran per IP |
| `a9ba3ea` | Perbaikan K7 — sandi lebih dari 72 byte ditolak saat masuk |
| `deda487` | Koleksi Postman dan skrip yang menjalankannya (31/31) |
| `99d0132` | Tangkapan layar dan skrip serangan versi awal |

Perbedaan versi awal dengan versi akhir bisa dilihat dengan
`git diff b82e641 -- "Tugas 5 - Autentikasi dan Peran/src"`.

## Daftar periksa terhadap versi awal AI

| Butir | Versi awal (`b82e641`) | Catatan |
|---|---|---|
| Kata sandi di-hash | **Lolos** | bcrypt *cost* 12; uji memeriksa hash cocok dengan pola `^\$2[aby]\$12\$`. Satu celah tepi: sandi lebih dari 72 byte dipotong saat masuk (K7). |
| Rahasia di variabel lingkungan, bukan di kode | **Lolos sebagian** | Tidak ada rahasia di kode, dan `.env` sudah di-*ignore*. Namun **penanganan** rahasianya bermasalah: sandi contoh di `.env.example` bisa langsung dipakai (K3), dan mengganti `ADMIN_PASSWORD` tidak berpengaruh (K2). |
| Masa berlaku token | **Lolos** | 24 jam, diperiksa di server, dan keluar mencabut sesi. Diuji dengan sesi yang dimundurkan ke tahun 2000. |
| Pesan galat tidak membocorkan informasi | **Lolos sebagian** | `/login` rapi (pesan dan waktu respons sama), tetapi `/register` membocorkan nama yang terdaftar: 409 dalam 1 ms dibanding 201 dalam 220 ms (K6). |
| 401 dan 403 tepat | **Lolos sebagian** | Endpoint admin benar (401/403/200), tetapi `/api/todos` menjawab **200/201/204 tanpa token** (K4). |

Dua kelemahan yang paling berbahaya (K1 dan K4) justru **tidak tercakup**
oleh kelima butir daftar periksa. Versi awal terlihat lolos kalau setiap butir
hanya dicentang satu per satu, padahal penyerang bisa menjadi admin (K1) dan
siapa pun bisa menghapus data tanpa masuk (K4).

## Kelemahan dan perbaikan

Setiap kelemahan dibuktikan dengan menyerang kode versi awal secara langsung
(`bukti/serangan-versi-awal.mjs`), lalu dikunci dengan uji regresi di
`test/security.test.js` yang gagal sebelum perbaikan dan lulus sesudahnya.

| # | Kelemahan di versi awal | Bukti pada `b82e641` | Dampak | Perbaikan | Commit |
|---|---|---|---|---|---|
| K1 | `ensureAdmin` menaikkan akun **yang sudah ada** dengan nama `ADMIN_USERNAME` menjadi admin, tanpa mengganti sandinya (`src/auth.js:126-133`). | Server berjalan tanpa `ADMIN_*` (hanya peringatan), penyerang mendaftar `admin`, lalu server dinyalakan ulang dengan `.env`. Hasilnya: penyerang masuk dengan `role: admin`, `/api/admin/users` 200, sedangkan sandi admin asli ditolak (401). | **Tinggi.** Penyerang mengambil alih peran admin. | Nama yang dipakai akun selain admin ditolak, dan server berhenti dengan pesan yang jelas (exit 1). | `c7c0310` |
| K2 | `ADMIN_PASSWORD` hanya dipakai saat akun admin belum ada. | Setelah sandi diganti di `.env` dan server dinyalakan ulang, sandi lama masih cocok (`true`) dan sandi baru tidak (`false`). | **Sedang.** Rotasi sandi yang bocor diam-diam tidak berpengaruh. | Saat server dinyalakan, sandi di env dicocokkan dengan hash yang tersimpan. Bila berbeda, hash diganti dan semua sesi admin dicabut. | `0af8637` |
| K3 | `.env.example` berisi `ADMIN_PASSWORD=ganti-dengan-sandi-kuat`, dan nilai itu lolos validasi. | `cp .env.example .env && npm start` langsung menghasilkan admin dengan sandi yang tertulis di repositori publik. | **Sedang.** Kredensial bawaan yang diketahui semua orang. | Nilai di `.env.example` dikosongkan dan diberi cara membuat sandi acak. Server menolak nilai contoh lama dan sandi admin di bawah 12 karakter. | `3011f6f` |
| K4 | `/api/todos` tidak memakai `requireAuth`, dan kegiatan tidak punya pemilik (`src/app.js:18`). | Tanpa token: POST 201, GET 200, DELETE 204. | **Tinggi.** Autentikasi hanya hiasan: siapa pun bisa membaca dan menghapus semua data. | `requireAuth` dipasang di `/api/todos` (401), ditambah kolom `user_id` dan setiap kueri disaring dengan pemiliknya. Milik orang lain dijawab 404. Basis data lama dimigrasi. | `f48a772` |
| K5 | Percobaan masuk tidak dibatasi. | 30 tebakan berturut-turut semuanya 401, dan tebakan ke-31 yang benar langsung 200. | **Sedang.** Tebakan sandi tanpa batas. bcrypt hanya memperlambat. | 5 kegagalan per (IP, nama) per 15 menit, dan 50 per IP. Setelah itu 429 + `Retry-After`, dan sandi yang benar pun ditahan. Pemeriksaan dilakukan sebelum bcrypt, dengan perlakuan yang sama untuk akun yang ada maupun tidak. | `ea72afa` |
| K6 | `/register` membocorkan nama mana yang terdaftar, padahal `/login` sudah disamarkan. | Nama terdaftar: 409 dalam 1 ms. Nama baru: 201 dalam 220 ms. Waktu `/login` untuk akun ada dan tidak ada sama (218 ms). | **Rendah–sedang.** Daftar nama akun bisa dikumpulkan untuk serangan K5. | Paling banyak 10 percobaan daftar per IP per jam. **Ini mitigasi, bukan penghapusan.** Jawaban 409 tetap ada, karena nama memang harus unik. | `eead41f` |
| K7 | Batas 72 byte hanya diperiksa saat daftar. bcrypt memotong sisanya diam-diam (`src/auth.js:21`). | Sandi 72 byte yang benar ditambah teks apa pun → 200. | **Rendah.** Dua sandi berbeda dianggap sama. | `verifyPassword` menolak sandi lebih dari 72 byte, dan bcrypt tetap dijalankan pada hash pengganti agar waktu responsnya sama. | `a9ba3ea` |

Nomor baris pada tabel merujuk ke berkas di commit `b82e641`.

### Yang sudah benar di versi awal

Supaya penilaiannya adil, beberapa keputusan AI di versi awal sudah tepat dan
dipertahankan:

- isian `role: "admin"` saat daftar diabaikan (tidak ada *mass assignment*);
- token disimpan sebagai hash SHA-256, bukan dalam bentuk mentah;
- hash pengganti (`DUMMY_HASH`) menyamakan waktu respons masuk untuk akun yang
  tidak ada;
- 401 disertai `WWW-Authenticate: Bearer`;
- `UNIQUE` di basis data menangani dua pendaftaran bersamaan, tidak hanya
  dicek di kode.

## Bukti pengujian

| Berkas | Isi |
|---|---|
| `bukti/tugas5.postman_collection.json` | Koleksi Postman v2.1 berisi 31 request, masing-masing dengan tes status. Isi `adminPassword` dengan nilai dari `.env` Anda, lalu jalankan dengan Collection Runner pada basis data yang masih kosong. |
| `bukti/jalankan-koleksi.mjs` | `npm run bukti`: menjalankan koleksi tanpa Postman terhadap server sungguhan (basis data sementara, sandi admin acak). |
| `bukti/hasil-koleksi.txt`, `.json` | Hasilnya: 31/31 sesuai harapan. Token dipotong. |
| `bukti/serangan-versi-awal.mjs`, `.txt` | Serangan K1–K7 terhadap kode `b82e641`. |
| `bukti/uji-keamanan-versi-awal.txt` | `test/security.test.js` pada versi awal: 2 lulus, 8 gagal. |
| `bukti/uji-keamanan-setelah-perbaikan.txt`, `bukti/uji-semua.txt` | Setelah perbaikan: 10/10 dan 18/18. |
| `screenshots/01`–`06` | Tangkapan layar keluaran di atas. |

## Keterbatasan yang diketahui

- **Pembatas disimpan di memori proses.** Hitungannya hilang saat server
  dinyalakan ulang dan tidak dibagi antarproses. Untuk beberapa instans,
  hitungannya perlu disimpan di Redis atau basis data.
- **IP di balik *reverse proxy*.** `req.ip` berisi alamat soket. Kalau API
  dipasang di balik proxy, gunakan `app.set('trust proxy', 1)`. Jangan
  mempercayai `X-Forwarded-For` begitu saja, karena header itu bisa dipalsukan
  untuk menghindari pembatas.
- **409 di `/register`** tetap membocorkan nama yang terdaftar (lihat K6).
  Kebocoran ini baru bisa hilang dengan pendaftaran berbasis email terverifikasi.
- **Sesi berlaku 24 jam tanpa batas diam.** Belum ada fitur "keluar dari semua
  perangkat", ganti sandi, maupun atur ulang sandi.
- **HTTPS** tidak ditangani oleh API ini. Token Bearer hanya aman kalau
  dikirim lewat TLS.
