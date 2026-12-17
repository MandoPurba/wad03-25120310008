# Tugas 6 — Pengujian Otomatis dan Uji Bug Sengaja

**Nama:** Romando Purba
**NIM:** 25120310008
**Kerangka:** Node.js 26 + TypeScript 7 + Express 5.3.0 + SQLite (`node:sqlite`) + `node:test`

Pengujian otomatis untuk API dari Tugas 5: **133 tes** dengan `node:test`,
terdiri dari tes unit untuk fungsi validasi dan perhitungan serta tes integrasi
untuk setiap endpoint. Setelah itu **tiga bug disisipkan dengan sengaja**
(mengganti operator, menghapus pengecekan peran, mengubah kode status) untuk
membuktikan bahwa tes benar-benar menangkapnya.

API yang diuji tetap memakai autentikasi JWT dan dua peran (`admin`,
`pengguna`) dari Tugas 5. Domain todo-nya diganti menjadi anggaran &
pengeluaran, supaya ada fungsi perhitungan yang benar-benar bisa dites unit
(lihat riwayat no. 2).

Riwayat pengerjaan:

1. API Tugas 5 disalin ke folder ini (`bbb3c99`).
2. Domain todo diganti menjadi anggaran & pengeluaran (`15ee798`). Rute todo
   langsung menulis SQL, sehingga hampir tidak ada fungsi yang bisa dites unit.
   Domain baru dipisah menjadi lapisan perhitungan murni, validasi murni, dan
   repositori SQL.
3. **Langkah 1:** 93 tes baru (`2275400`), ditambah 2 tes galat umum (404
   dan 413) setelah laporan cakupan menunjukkan jalur itu belum dites
   (`97007c9`).
4. Komentar panjang diganti komentar satu baris per fungsi (`ca3cda7`).
5. **Langkah 2:** skrip bug sengaja dan bukti keluarannya (`151d2c9`,
   dijalankan ulang di `97007c9`).
6. README, jurnal AI, gambar, dan PDF (`c71203c` dan sesudahnya).

## Menjalankan

```bash
cd "Tugas 6 - Pengujian Otomatis dan Uji Bug Sengaja"
npm install
cp .env.example .env    # isi JWT_SECRET (wajib) dan ADMIN_PASSWORD
npm start               # http://localhost:3000
npm run seed            # opsional: akun uji budi dan cici beserta anggaran & pengeluarannya
npm run typecheck       # pemeriksaan tipe (tsc)
npm test                # 133 tes
npm run test:cakupan    # 133 tes + laporan cakupan baris/cabang/fungsi
npm run bukti:bug       # sisipkan 3 bug satu per satu, jalankan tes, pulihkan kode
```

Tidak ada langkah build: Node 26 menjalankan `.ts` langsung, `tsc` hanya
memeriksa tipe. Di macOS yang memakai baterai, jalankan `npm run bukti:bug`
dengan `caffeinate -i` supaya Mac tidak tidur di tengah tes (lihat
[Keterbatasan](#keterbatasan-yang-diketahui)).

## Struktur folder

```
src/
├── services/anggaran.ts      perhitungan MURNI: sisa, persen, status, ringkasan
├── validators/keuangan.ts    validasi MURNI: tanggal, bulan, rupiah, kategori, id
├── validators/credentials.ts validasi nama pengguna dan sandi
├── repositories/keuangan.ts  semua kueri SQL anggaran & pengeluaran
├── routes/                   hanya menyambungkan validator → repositori → perhitungan
├── middleware/               authenticate (401), authorize (403), pembatas, galat
├── services/                 password (bcrypt), token (JWT), session, admin
├── db/                       skema SQLite dan seeder
└── app.ts, server.ts, config.ts
test/
├── unit/                     validasi.test.ts, anggaran.test.ts, rateLimit.test.ts
├── integration/              keuangan.test.ts + auth, jwt, users, seed (warisan Tugas 5)
└── security/                 k1-k7.test.ts (warisan Tugas 5)
bukti/
├── skrip/uji-bug.ts          npm run bukti:bug
└── hasil/                    keluaran tes sebelum, selama, dan sesudah bug
screenshots/                  gambar dari berkas bukti/hasil
```

Fungsi di `services/anggaran.ts` dan `validators/` tidak menyentuh basis data,
jam, atau jaringan. Masukan yang sama selalu memberi keluaran yang sama, jadi
fungsi-fungsi itu bisa dites unit tanpa server.

## Endpoint

Semua endpoint di bawah ini wajib membawa `Authorization: Bearer <token>`.
Endpoint autentikasi (`/api/auth/register`, `/login`, `/logout`, `/me`) sama
seperti Tugas 5.

| Method | Path | Jawaban |
|---|---|---|
| `POST` | `/api/pengeluaran` | 201 + `Location`, 400 dengan `details` per kolom |
| `GET` | `/api/pengeluaran?bulan=YYYY-MM` | 200 (milik sendiri, urut tanggal), 400 bila `bulan` salah |
| `GET`, `DELETE` | `/api/pengeluaran/:id` | 200 / 204, 404 untuk id milik orang lain, tidak ada, atau tidak sah |
| `PUT` | `/api/anggaran` | 201 bila dibuat, 200 bila batas (kategori, bulan) yang sama diganti |
| `GET` | `/api/anggaran?bulan=YYYY-MM` | 200 |
| `GET` | `/api/ringkasan?bulan=YYYY-MM` | 200 berisi hasil hitung, 400 bila `bulan` tidak ada atau salah |
| `GET` | `/api/admin/users/:id/ringkasan?bulan=` | khusus admin: 200, 403 untuk pengguna, 404 id tidak ada |

Aturan perhitungan (rupiah selalu bilangan bulat):

| Status | Syarat |
|---|---|
| `aman` | terpakai < 80% batas |
| `waspada` | 80% ≤ terpakai ≤ 100% (tepat habis masih waspada) |
| `lewat` | terpakai > batas |
| `tanpa-anggaran` | ada pengeluaran, tetapi kategori itu tidak punya batas |

Status dihitung dengan perkalian bilangan bulat (`terpakai * 100 >= batas * 80`),
bukan dari persen yang sudah dibulatkan. Contohnya, 799.960 dari 1.000.000
(79,996%) tampil sebagai `persen: 80` tetapi statusnya tetap `aman`.

## Langkah 1 — Tes

| Berkas | Jenis | Tes | Yang diuji |
|---|---|---|---|
| `test/unit/validasi.test.ts` | unit | 43 | `isTanggalValid`, `isBulanValid`, `isUangValid`, `validatePengeluaran`, `validateAnggaran`, `parseId`, `validateCredentials` |
| `test/unit/anggaran.test.ts` | unit | 27 | `sisaAnggaran`, `persenTerpakai`, `statusAnggaran`, `jumlahHari`, `totalPerKategori`, `ringkasBulanan` |
| `test/integration/keuangan.test.ts` | integrasi | 25 | semua endpoint pengeluaran, anggaran, ringkasan, ringkasan admin, 404, 413 |
| 6 berkas warisan Tugas 5 | unit, integrasi, keamanan | 38 | auth, JWT, peran, data per pengguna, seeder, K1–K7 |
| **Jumlah** | | **133** | |

Tes integrasi menyalakan aplikasi sungguhan (Express + SQLite di memori) di
port acak, lalu memanggilnya lewat HTTP.

### Kasus tepi dan galat

- **Batas status:** 799.999 → aman, 800.000 → waspada, 999.999 dan 1.000.000 →
  waspada, 1.000.001 → lewat. Batas kecil yang 80%-nya pecahan (batas 3).
- **Masukan tidak masuk akal ke fungsi hitung:** batas 0 (mencegah pembagian
  dengan nol), batas negatif, pecahan, `NaN`, terpakai negatif → `RangeError`.
- **Tanggal:** 30 Februari, 29 Februari di 2026 (bukan kabisat) / 2028 / 1900 /
  2000, 31 April, bulan 00 dan 13, hari 00, format tanpa nol, tanggal berjam.
  `Date.parse('2026-02-30')` di Node menghasilkan 2 Maret, jadi validator
  sengaja tidak memakainya.
- **Uang:** 0, −1, 1, 1 miliar, 1 miliar + 1, `1.5`, `"25000"` (string),
  `NaN`, `Infinity`, `true`, `null`.
- **Panjang:** username 2/3/30/31 karakter, sandi 7/8 karakter, sandi 72 dan
  74 **byte** dengan karakter `é` (2 byte), catatan 200/201 karakter.
- **Id di URL:** `abc`, `0`, `-1`, `1.5`, `1e3`, spasi di depan, di luar
  `MAX_SAFE_INTEGER` → 404.
- **Body:** objek kosong (semua kolom dilaporkan sekaligus), array, `null`,
  JSON rusak (400, bukan 500), lebih dari 10 kb (413), kolom tambahan seperti
  `user_id` diabaikan.
- **Query:** `?bulan` tidak ada, kosong, `2026-13`, `Desember`, atau dikirim
  dua kali → 400.
- **Ringkasan:** bulan tanpa data memberi 0, bukan `NaN`; data bulan lain
  diabaikan; rata-rata harian Februari kabisat dibagi 29; ringkasan berubah
  setelah pengeluaran dihapus (lewat → waspada → aman).
- **Akses:** tanpa token 401; data orang lain 404; pengguna biasa ke endpoint
  admin 403, termasuk untuk datanya sendiri; admin ke id yang tidak ada 404.

### Cakupan

`npm run test:cakupan` (keluaran lengkap: `bukti/hasil/cakupan.txt`):

| Berkas | Baris | Cabang | Fungsi |
|---|---|---|---|
| `services/anggaran.ts` | 100% | 100% | 100% |
| `validators/keuangan.ts` | 100% | 100% | 100% |
| `validators/credentials.ts` | 100% | 100% | 100% |
| `middleware/authorize.ts` | 100% | 100% | 100% |
| Semua berkas `src/` | lihat `cakupan.txt` | | |

`server.ts` tercakup rendah karena dijalankan sebagai proses terpisah di tes K3
dan `jwt.test.ts`, sehingga tidak terhitung oleh pengukur cakupan di proses tes.

## Langkah 2 — Bug sengaja

`npm run bukti:bug` (`bukti/skrip/uji-bug.ts`) menjalankan tes pada kode yang
bersih, lalu untuk setiap bug: mengganti satu baris kode, menjalankan
**38 tes lama** (warisan Tugas 5) dan **133 tes lengkap**, menyimpan
keluarannya, lalu memulihkan berkasnya (juga saat galat atau Ctrl+C). Bug
tidak pernah di-commit.

| Bug | Jenis | Perubahan | 38 tes lama | 133 tes lengkap |
|---|---|---|---|---|
| 1 | mengganti operator | `src/services/anggaran.ts`: `terpakai * 100 >= batas * 80` → `>` | **lolos** (38/38 lulus) | **tertangkap** (3 gagal) |
| 2 | menghapus pengecekan peran | `src/middleware/authorize.ts`: `!req.user \|\| !roles.includes(req.user.role)` → `!req.user` | tertangkap (3 gagal) | tertangkap (4 gagal) |
| 3 | mengubah kode status | `src/routes/keuangan.routes.ts`: `res.status(201)` → `res.status(200)` pada `POST /api/pengeluaran` | tertangkap (1 gagal) | tertangkap (2 gagal) |

Tes yang menangkap setiap bug:

| Bug | Tes |
|---|---|
| 1 | `unit/anggaran.test.ts` › "800.000 dari 1.000.000 -> waspada (tepat 80%)"<br>`unit/anggaran.test.ts` › "ringkasan lengkap: per kategori, total, jumlah transaksi, rata-rata harian"<br>`integration/keuangan.test.ts` › "menghitung dari data di basis data: tepat 80% -> waspada" |
| 2 | `integration/auth.test.ts` › "endpoint admin: 401 tanpa token, 403 untuk pengguna, 200 untuk admin"<br>`integration/jwt.test.ts` › "peran dibaca dari basis data, bukan dari klaim role di token"<br>`integration/users.test.ts` › "peran pengguna tidak bisa membuka endpoint admin: 403"<br>`integration/keuangan.test.ts` › "pengguna biasa 403, termasuk untuk datanya sendiri; tanpa token 401" |
| 3 | `security/k1-k7.test.ts` › "pengguna lain tidak bisa melihat atau menghapus"<br>`integration/keuangan.test.ts` › "201 + Location, dan isinya bisa dibaca kembali lewat Location" |

**Bug 1 lolos dari tes lama.** Tidak satu pun dari 38 tes warisan Tugas 5
memeriksa nilai tepat di ambang 80%, jadi `>=` yang berubah menjadi `>` tidak
terdeteksi. Bug itu baru tertangkap oleh tes batas di Langkah 1, yang sengaja
menguji nilai tepat di ambang dan satu rupiah di bawahnya. Bug 2 dan bug 3
sudah tertangkap tes lama, dan tes baru menambah satu penangkap lagi untuk
masing-masing.

## Bukti

| Berkas | Isi |
|---|---|
| `bukti/hasil/ringkasan-bug.md` | Ringkasan otomatis: diff setiap bug, jumlah lulus/gagal, nama tes yang gagal |
| `bukti/hasil/00-sebelum-bug.txt` | Keluaran 133 tes pada kode bersih |
| `bukti/hasil/0N-bugN-tes-lama.txt` | Keluaran 38 tes lama saat bug N disisipkan |
| `bukti/hasil/0N-bugN-tes-lengkap.txt` | Keluaran 133 tes saat bug N disisipkan |
| `bukti/hasil/99-setelah-dipulihkan.txt` | Keluaran 133 tes setelah kode dipulihkan |
| `bukti/hasil/konsol-bukti-bug.txt` | Keluaran konsol `npm run bukti:bug` |
| `bukti/hasil/cakupan.txt` | Keluaran `npm run test:cakupan` |
| `screenshots/` | Gambar dari berkas-berkas di atas. Isinya tidak diubah; hanya baris di tengah yang dilewati dan ditandai `⋮`. |

## Keterbatasan yang diketahui

- **Tes bergantung pada jam dinding.** Beberapa tes punya batas waktu 30 detik.
  Kalau komputer tidur di tengah jalannya tes, tes itu ditandai *timed out*
  walaupun kodenya benar. Ini pernah terjadi saat pengerjaan (lihat jurnal AI
  Entri 28), jadi bukti dijalankan dengan `caffeinate -i`.
- **bcrypt membuat tes integrasi lambat** (~1 detik per tes untuk mendaftar
  dan masuk). Seluruh 133 tes butuh sekitar 30–40 detik.
- **Bug disisipkan dengan penggantian teks.** Kalau baris yang ditargetkan
  diubah, skrip berhenti dengan pesan "teks asli harus muncul tepat sekali"
  dan tidak menjalankan tes dengan kode yang salah.
- Keterbatasan Tugas 5 (pembatas di memori, JWT tanpa *refresh token*, dan
  lainnya) masih berlaku.
