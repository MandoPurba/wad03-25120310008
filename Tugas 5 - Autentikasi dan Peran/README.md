# Tugas 5 — Autentikasi dan Peran

**Nama:** Romando Purba
**NIM:** 25120310008
**Kerangka:** Node.js 26 + TypeScript 7 + Express 5.3.0 + SQLite (`node:sqlite`) + bcryptjs 3.0.3 + jose 6.3.1 (JWT)

API kegiatan (to-do) dengan daftar, masuk, keluar, sandi yang di-hash dengan
bcrypt, JWT yang punya masa berlaku, dan dua peran (`admin` dan `pengguna`)
dengan satu endpoint khusus admin.

Riwayat pengerjaan:

1. Repo ini belum punya API Node dari latihan sesi 7 dan 9, jadi API CRUD
   sederhana dibuat lebih dulu dengan satu sumber daya, yaitu kegiatan
   (`6c94640`).
2. Versi awal autentikasi dibuat oleh AI dan di-commit **apa adanya**
   (`b82e641`), lalu diaudit dengan daftar periksa. Ada 7 kelemahan (K1–K7)
   yang ditemukan, dan masing-masing diperbaiki dalam commit tersendiri.
3. Setelah itu API dikembangkan dengan lima prompt lanjutan: TypeScript, JWT,
   middleware dan endpoint data per pengguna, seeder, dan struktur folder
   (lihat [Pengembangan lanjutan](#pengembangan-lanjutan-prompt-15)).

## Menjalankan

```bash
cd "Tugas 5 - Autentikasi dan Peran"
npm install
cp .env.example .env    # isi JWT_SECRET (wajib) dan ADMIN_PASSWORD
npm start               # http://localhost:3000
npm run seed            # opsional: akun uji budi dan cici beserta kegiatannya
npm run typecheck       # pemeriksaan tipe (tsc, tanpa build)
npm test                # 38 uji
npm run bukti           # menjalankan koleksi Postman terhadap server sungguhan
```

Tidak ada langkah build. Node 26 menjalankan berkas `.ts` langsung dengan
membuang anotasi tipenya (*type stripping*), sedangkan `tsc` hanya dipakai
untuk memeriksa tipe.

`.env` tidak di-commit (sudah ada di `.gitignore`). Kunci dan sandi acak bisa
dibuat dengan:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

| Variabel | Wajib | Keterangan |
|---|---|---|
| `JWT_SECRET` | ya | Kunci HS256, minimal 32 karakter. Server tidak menyala tanpanya. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | tidak | Akun admin dibuat saat server dinyalakan. Sandi minimal 12 karakter. |
| `PORT`, `DB_PATH` | tidak | Bawaan: `3000` dan `data/kegiatan.db`. |
| `SEED_PASSWORD` | tidak | Untuk `npm run seed`. Kalau kosong, setiap akun mendapat sandi acak yang dicetak sekali. |

## Struktur folder

```
src/
├── server.ts                 titik masuk: config → basis data → admin → listen
├── app.ts                    merakit Express: middleware global, rute, galat
├── config.ts                 membaca dan memeriksa variabel lingkungan
├── types.ts                  UserRow, TodoRow, PublicUser, Role, Priority
├── db/
│   ├── database.ts           openDatabase, skema, migrasi
│   └── seed.ts               npm run seed: akun uji budi dan cici
├── middleware/
│   ├── authenticate.ts       JWT + jti tercatat, kalau tidak → 401
│   ├── authorize.ts          authorize(...peran), authorizeSelfOrAdmin → 403
│   ├── rateLimit.ts          pembatas percobaan → 429
│   └── errorHandler.ts       404, JSON rusak 400, 413, 500
├── routes/
│   ├── auth.routes.ts        /api/auth: register, login, logout, me
│   ├── users.routes.ts       /api/users: me, :id
│   ├── todos.routes.ts       /api/todos: CRUD milik sendiri
│   └── admin.routes.ts       /api/admin: users
├── services/
│   ├── password.ts           bcrypt: hashPassword, verifyPassword
│   ├── token.ts              JWT: menerbitkan dan memeriksa
│   ├── session.ts            catatan jti: record, revoke, revokeAll
│   └── admin.ts              ensureAdmin, syarat sandi admin
├── validators/
│   ├── credentials.ts        nama pengguna dan sandi
│   └── todo.ts               body kegiatan, id dari URL
└── utils/
    └── serializers.ts        baris SQLite → JSON (tanpa password_hash)
test/
├── helpers.ts                startApp, client, runServer, freePort
├── unit/                     rateLimit
├── integration/              auth, jwt, users, seed
└── security/                 k1-k7: uji regresi audit versi awal
bukti/
├── postman/                  koleksi Postman (38 request)
├── skrip/                    jalankan-koleksi.ts, serangan-versi-awal.mjs
└── hasil/                    keluaran uji, koleksi, dan serangan
screenshots/                  tangkapan layar 01–09
```

Ketergantungan hanya mengalir satu arah: `app` → `routes` → `middleware` /
`validators` / `utils` → `services` → `types`. Tidak ada lapisan bawah yang
meng-import lapisan di atasnya. Berkas rute hanya berisi daftar endpoint dan
kuerinya. Logika sandi, token, dan sesi berada di `services`, sehingga bisa
diuji tanpa HTTP.

## Endpoint

| Metode | Path | Akses | Jawaban |
|---|---|---|---|
| GET | `/api/health` | publik | 200 |
| POST | `/api/auth/register` | publik | 201; 400 data tidak valid; 409 nama sudah dipakai; 429 terlalu sering |
| POST | `/api/auth/login` | publik | 200 `{token, tokenType, expiresAt, user}`; 401; 429 + `Retry-After` |
| POST | `/api/auth/logout` | masuk | 204, JWT itu dicabut |
| GET | `/api/auth/me` | masuk | 200 profil sendiri |
| GET | `/api/users/me` | masuk | 200 `{user, summary, todos}` **milik sendiri** |
| GET | `/api/users/:id` | pemilik atau admin | 200; 403 untuk pengguna lain (termasuk id yang tidak ada); admin: 404 bila tidak ada |
| GET | `/api/todos` | masuk | 200 kegiatan milik sendiri |
| POST | `/api/todos` | masuk | 201; 400 |
| GET, PATCH, DELETE | `/api/todos/:id` | masuk, pemilik | 200/204; 404 bila bukan milik sendiri |
| GET | `/api/admin/users` | **khusus admin** | 200; 401 tanpa token; 403 untuk peran pengguna |

Token dikirim dalam header `Authorization: Bearer <JWT>`.

## Cara kerja autentikasi dan otorisasi

| Bagian | Keputusan |
|---|---|
| Sandi | bcrypt dengan *cost* 12. Panjangnya 8 karakter sampai 72 byte (batas bcrypt), dan pembatasan ini berlaku saat daftar **dan** saat masuk. Hash tidak pernah ikut terkirim dalam respons. |
| Token | JWT HS256 (`jose`) dengan klaim `sub`, `jti`, `iss`, `aud`, `iat`, dan `exp`. Kunci hanya diambil dari `JWT_SECRET`, tanpa nilai cadangan di kode. Algoritma dikunci saat verifikasi, sehingga token `"alg": "none"` ditolak. |
| Masa berlaku | 1 jam (`exp`). |
| Keluar dan pencabutan | JWT sendiri tidak bisa ditarik kembali, jadi `jti` setiap token dicatat di tabel `sessions`. Keluar menghapus `jti` itu sehingga token langsung ditolak, walaupun tanda tangannya masih sah. Mengganti `ADMIN_PASSWORD` mencabut semua sesi admin. |
| Peran | Klaim `role` di token hanya informasi untuk klien. Otorisasi selalu membaca peran dari basis data, sehingga perubahan peran langsung berlaku dan klaim yang diubah tidak berpengaruh. |
| Middleware | `authenticate` → **401** + `WWW-Authenticate: Bearer`. `authorize('admin')` → **403** bila peran tidak cukup. `authorizeSelfOrAdmin` → **403** bila bukan pemilik `:id` dan bukan admin. Keputusan ini diambil dari URL **sebelum** basis data dibaca, sehingga 403 tidak membocorkan id mana yang ada. |
| Data kegiatan | Setiap kueri disaring dengan `user_id`. Kegiatan milik orang lain dijawab **404**, supaya keberadaan id-nya tidak terbocorkan. |
| Pesan galat | Nama salah dan sandi salah mendapat pesan yang sama dan waktu respons yang sama (bcrypt tetap dijalankan pada hash pengganti). Galat 500 tidak menyertakan detail. |

## Pengembangan lanjutan (prompt 1–5)

Setelah audit, API dikembangkan dengan lima prompt. Setiap prompt menjadi satu
commit, dan pelajaran dari audit K1–K7 diterapkan pada setiap perubahan.

| # | Prompt | Perubahan | Keputusan keamanan | Commit |
|---|---|---|---|---|
| 1 | "ganti ke typescript" | Semua berkas menjadi `.ts`. Node menjalankannya langsung, dan `tsc --noEmit` dengan `strict` dan `noUncheckedIndexedAccess` dipakai untuk pemeriksaan tipe. | Perilaku tidak berubah: 18/18 uji tetap lulus. | `2459dc1` |
| 2 | "tambahkan jwt" | Token acak diganti JWT HS256. `jti` dicatat untuk keluar dan pencabutan. | Kunci hanya dari env dan wajib ada (server menolak kunci kosong, kurang dari 32 karakter, atau nilai contoh). Algoritma dikunci. Ada `exp`, `iss`, dan `aud`. Peran dibaca dari basis data, bukan dari token. | `7b0c9cc` |
| 3 | "buat middleware & authorization & endpoint data user masing-masing" | `authenticate`, `authorize`, `authorizeSelfOrAdmin`. `GET /api/users/me` dan `GET /api/users/:id`. | `/me` tidak menerima id dari klien. 403 diputuskan sebelum basis data dibaca, sehingga sama untuk id milik orang lain maupun id yang tidak ada. | `7e69375` |
| 4 | "buatkan user 2 untuk testing di seeder" | `npm run seed`: akun budi dan cici (peran `pengguna`) beserta kegiatannya. | Tidak ada sandi di kode (pelajaran K3): sandi diambil dari `SEED_PASSWORD` atau dibuat acak lalu dicetak sekali. Akun yang sudah ada tidak diubah (pelajaran K1). Seeder menolak berjalan saat `NODE_ENV=production`. | `f5f4d43` |
| 5 | "structure folder harus rapi" | Struktur `config`, `db`, `middleware`, `routes`, `services`, `validators`, `utils`. Uji dibagi menjadi `unit`, `integration`, dan `security`. | Tidak ada lagi tiga berkas bernama `auth.ts`. Pemeriksaan env dipusatkan di `config.ts`. | `92c201e` |

Uji yang ditambahkan untuk JWT (`test/integration/jwt.test.ts`) mencoba
pemalsuan secara langsung, yaitu token `alg: none`, kunci lain, klaim `role`
yang diubah, token kedaluwarsa, `jti` yang tidak tercatat, dan token setelah
keluar. Semuanya ditolak dengan 401.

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
| `deda487` | Koleksi Postman dan skrip yang menjalankannya |
| `99d0132` | Tangkapan layar dan skrip serangan versi awal |
| `58ec92c`, `9729c06` | README, jurnal AI, dan PDF kumpulan pertama |
| `2459dc1` | Prompt 1 — migrasi ke TypeScript |
| `7b0c9cc` | Prompt 2 — token sesi diganti JWT |
| `7e69375` | Prompt 3 — middleware otorisasi dan endpoint data per pengguna |
| `f5f4d43` | Prompt 4 — seeder dua akun uji |
| `92c201e` | Prompt 5 — struktur folder dirapikan |

Perbedaan versi awal AI dengan versi akhir bisa dilihat dengan
`git diff b82e641 -- "Tugas 5 - Autentikasi dan Peran/src"`.

## Audit versi awal AI

Bagian ini menilai versi awal autentikasi buatan AI (`b82e641`), sebelum
prompt lanjutan. Nama berkas dan nomor baris merujuk ke commit itu.

### Daftar periksa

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

### Kelemahan dan perbaikan

Setiap kelemahan dibuktikan dengan menyerang kode versi awal secara langsung
(`bukti/skrip/serangan-versi-awal.mjs`), lalu dikunci dengan uji regresi
(sekarang `test/security/k1-k7.test.ts`) yang gagal sebelum perbaikan dan
lulus sesudahnya. Semua uji regresi itu tetap lulus setelah migrasi ke
TypeScript, JWT, dan perombakan struktur folder.

| # | Kelemahan di versi awal | Bukti pada `b82e641` | Dampak | Perbaikan | Commit |
|---|---|---|---|---|---|
| K1 | `ensureAdmin` menaikkan akun **yang sudah ada** dengan nama `ADMIN_USERNAME` menjadi admin, tanpa mengganti sandinya (`src/auth.js:126-133`). | Server berjalan tanpa `ADMIN_*` (hanya peringatan), penyerang mendaftar `admin`, lalu server dinyalakan ulang dengan `.env`. Hasilnya: penyerang masuk dengan `role: admin`, `/api/admin/users` 200, sedangkan sandi admin asli ditolak (401). | **Tinggi.** Penyerang mengambil alih peran admin. | Nama yang dipakai akun selain admin ditolak, dan server berhenti dengan pesan yang jelas (exit 1). | `c7c0310` |
| K2 | `ADMIN_PASSWORD` hanya dipakai saat akun admin belum ada. | Setelah sandi diganti di `.env` dan server dinyalakan ulang, sandi lama masih cocok (`true`) dan sandi baru tidak (`false`). | **Sedang.** Rotasi sandi yang bocor diam-diam tidak berpengaruh. | Saat server dinyalakan, sandi di env dicocokkan dengan hash yang tersimpan. Bila berbeda, hash diganti dan semua sesi admin dicabut. | `0af8637` |
| K3 | `.env.example` berisi `ADMIN_PASSWORD=ganti-dengan-sandi-kuat`, dan nilai itu lolos validasi. | `cp .env.example .env && npm start` langsung menghasilkan admin dengan sandi yang tertulis di repositori publik. | **Sedang.** Kredensial bawaan yang diketahui semua orang. | Nilai di `.env.example` dikosongkan dan diberi cara membuat sandi acak. Server menolak nilai contoh lama dan sandi admin di bawah 12 karakter. | `3011f6f` |
| K4 | `/api/todos` tidak memakai `requireAuth`, dan kegiatan tidak punya pemilik (`src/app.js:18`). | Tanpa token: POST 201, GET 200, DELETE 204. | **Tinggi.** Autentikasi hanya hiasan: siapa pun bisa membaca dan menghapus semua data. | `requireAuth` dipasang di `/api/todos` (401), ditambah kolom `user_id` dan setiap kueri disaring dengan pemiliknya. Milik orang lain dijawab 404. Basis data lama dimigrasi. | `f48a772` |
| K5 | Percobaan masuk tidak dibatasi. | 30 tebakan berturut-turut semuanya 401, dan tebakan ke-31 yang benar langsung 200. | **Sedang.** Tebakan sandi tanpa batas. bcrypt hanya memperlambat. | 5 kegagalan per (IP, nama) per 15 menit, dan 50 per IP. Setelah itu 429 + `Retry-After`, dan sandi yang benar pun ditahan. Pemeriksaan dilakukan sebelum bcrypt, dengan perlakuan yang sama untuk akun yang ada maupun tidak. | `ea72afa` |
| K6 | `/register` membocorkan nama mana yang terdaftar, padahal `/login` sudah disamarkan. | Nama terdaftar: 409 dalam 1 ms. Nama baru: 201 dalam 220 ms. Waktu `/login` untuk akun ada dan tidak ada sama (218 ms). | **Rendah–sedang.** Daftar nama akun bisa dikumpulkan untuk serangan K5. | Paling banyak 10 percobaan daftar per IP per jam. **Ini mitigasi, bukan penghapusan.** Jawaban 409 tetap ada, karena nama memang harus unik. | `eead41f` |
| K7 | Batas 72 byte hanya diperiksa saat daftar. bcrypt memotong sisanya diam-diam (`src/auth.js:21`). | Sandi 72 byte yang benar ditambah teks apa pun → 200. | **Rendah.** Dua sandi berbeda dianggap sama. | `verifyPassword` menolak sandi lebih dari 72 byte, dan bcrypt tetap dijalankan pada hash pengganti agar waktu responsnya sama. | `a9ba3ea` |

### Yang sudah benar di versi awal

Supaya penilaiannya adil, beberapa keputusan AI di versi awal sudah tepat dan
dipertahankan:

- isian `role: "admin"` saat daftar diabaikan (tidak ada *mass assignment*);
- token disimpan sebagai hash SHA-256, bukan dalam bentuk mentah (kemudian
  diganti JWT pada prompt 2, dengan prinsip yang sama: token tidak disimpan);
- hash pengganti (`DUMMY_HASH`) menyamakan waktu respons masuk untuk akun yang
  tidak ada;
- 401 disertai `WWW-Authenticate: Bearer`;
- `UNIQUE` di basis data menangani dua pendaftaran bersamaan, tidak hanya
  dicek di kode.

## Bukti pengujian

| Berkas | Isi |
|---|---|
| `bukti/postman/tugas5.postman_collection.json` | Koleksi Postman v2.1 berisi 38 request, masing-masing dengan tes status. Isi `adminPassword` dengan nilai dari `.env` Anda, lalu jalankan dengan Collection Runner pada basis data yang masih kosong (koleksi mendaftarkan budi dan cici sendiri, jadi jangan jalankan seeder lebih dulu). |
| `bukti/skrip/jalankan-koleksi.ts` | `npm run bukti`: menjalankan koleksi tanpa Postman terhadap server sungguhan (basis data sementara, sandi admin dan `JWT_SECRET` acak). |
| `bukti/hasil/hasil-koleksi.txt`, `.json` | Hasilnya: 38/38 sesuai harapan. Token dipotong. |
| `bukti/hasil/uji-semua.txt` | `npm test` versi akhir: 38/38. |
| `bukti/skrip/serangan-versi-awal.mjs`, `bukti/hasil/serangan-versi-awal.txt` | Serangan K1–K7 terhadap kode `b82e641`. |
| `bukti/hasil/uji-keamanan-versi-awal.txt`, `uji-keamanan-setelah-perbaikan.txt` | Uji regresi pada versi awal (2 lulus, 8 gagal) dan setelah perbaikan K1–K7 (10/10). |
| `screenshots/01`–`03`, `06` | Audit versi awal: serangan, uji sebelum dan sesudah, server menolak menyala. |
| `screenshots/04`, `05`, `07` | Koleksi Postman versi akhir (JWT dan data per pengguna). |
| `screenshots/08`, `09` | `tsc` + `npm test` versi akhir, dan seeder. |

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
- **JWT berlaku 1 jam tanpa *refresh token*.** Setelah itu pengguna harus
  masuk lagi. Belum ada fitur ganti sandi, atur ulang sandi, maupun "keluar
  dari semua perangkat" untuk pengguna biasa.
- **Kunci HS256 dipakai bersama** untuk menandatangani dan memeriksa token.
  Mengganti `JWT_SECRET` membuat semua token lama gugur. Untuk layanan yang
  hanya perlu memeriksa token, kunci asimetris (RS256/EdDSA) lebih tepat.
- **Isi JWT bisa dibaca siapa pun** (hanya di-*encode* base64). Karena itu isinya
  hanya id, `jti`, dan peran, tanpa data rahasia.
- **HTTPS** tidak ditangani oleh API ini. Token Bearer hanya aman kalau
  dikirim lewat TLS.
