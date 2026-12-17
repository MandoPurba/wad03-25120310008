# Hasil uji bug sengaja

Dijalankan: 16 Desember 2026 pukul 20.02.27 · Node v26.13.0

## Sebelum bug disisipkan

- **38 tes lama (warisan Tugas 5)**: 38/38 lulus (semua lulus)
- **Tes lengkap**: 131/131 lulus (semua lulus)

## BUG1: Operator ambang waspada >= diganti >

Jenis: mengganti operator · Berkas: `src/services/anggaran.ts`

```diff
- if (terpakai * 100 >= batas * AMBANG_WASPADA) return 'waspada';
+ if (terpakai * 100 > batas * AMBANG_WASPADA) return 'waspada';
```

- **38 tes lama (warisan Tugas 5)**: 38/38 lulus (semua lulus, bug LOLOS)
- **Tes lengkap**: 128/131 lulus (3 gagal, bug TERTANGKAP)
  - `test/integration/keuangan.test.ts`: menghitung dari data di basis data: tepat 80% -> waspada
  - `test/unit/anggaran.test.ts`: 800.000 dari 1.000.000 -> waspada (tepat 80%)
  - `test/unit/anggaran.test.ts`: ringkasan lengkap: per kategori, total, jumlah transaksi, rata-rata harian

## BUG2: Pengecekan peran di authorize() dihapus

Jenis: menghapus pengecekan peran · Berkas: `src/middleware/authorize.ts`

```diff
- if (!req.user || !roles.includes(req.user.role)) {
+ if (!req.user) {
```

- **38 tes lama (warisan Tugas 5)**: 35/38 lulus (3 gagal, bug TERTANGKAP)
  - `test/integration/auth.test.ts`: endpoint admin: 401 tanpa token, 403 untuk pengguna, 200 untuk admin
  - `test/integration/jwt.test.ts`: peran dibaca dari basis data, bukan dari klaim role di token
  - `test/integration/users.test.ts`: peran pengguna tidak bisa membuka endpoint admin: 403
- **Tes lengkap**: 127/131 lulus (4 gagal, bug TERTANGKAP)
  - `test/integration/auth.test.ts`: endpoint admin: 401 tanpa token, 403 untuk pengguna, 200 untuk admin
  - `test/integration/jwt.test.ts`: peran dibaca dari basis data, bukan dari klaim role di token
  - `test/integration/keuangan.test.ts`: pengguna biasa 403, termasuk untuk datanya sendiri; tanpa token 401
  - `test/integration/users.test.ts`: peran pengguna tidak bisa membuka endpoint admin: 403

## BUG3: POST /api/pengeluaran menjawab 200, bukan 201

Jenis: mengubah kode status · Berkas: `src/routes/keuangan.routes.ts`

```diff
- res.status(201).location(`/api/pengeluaran/${row.id}`)
+ res.status(200).location(`/api/pengeluaran/${row.id}`)
```

- **38 tes lama (warisan Tugas 5)**: 37/38 lulus (1 gagal, bug TERTANGKAP)
  - `test/security/k1-k7.test.ts`: pengguna lain tidak bisa melihat atau menghapus
- **Tes lengkap**: 129/131 lulus (2 gagal, bug TERTANGKAP)
  - `test/integration/keuangan.test.ts`: 201 + Location, dan isinya bisa dibaca kembali lewat Location
  - `test/security/k1-k7.test.ts`: pengguna lain tidak bisa melihat atau menghapus

## Setelah kode dipulihkan

- **Tes lengkap**: 131/131 lulus (semua lulus)
