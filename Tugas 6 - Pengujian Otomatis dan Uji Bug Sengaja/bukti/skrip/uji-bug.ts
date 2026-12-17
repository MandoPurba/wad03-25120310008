import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface Bug {
  id: string;
  judul: string;
  jenis: string;
  berkas: string;
  asli: string;
  bug: string;
}

interface HasilUji {
  tests: number;
  pass: number;
  fail: number;
  gagal: { berkas: string; nama: string }[];
  keluaran: string;
}

const HASIL = 'bukti/hasil';

const BUGS: Bug[] = [
  {
    id: 'bug1',
    judul: 'Operator ambang waspada >= diganti >',
    jenis: 'mengganti operator',
    berkas: 'src/services/anggaran.ts',
    asli: "if (terpakai * 100 >= batas * AMBANG_WASPADA) return 'waspada';",
    bug: "if (terpakai * 100 > batas * AMBANG_WASPADA) return 'waspada';",
  },
  {
    id: 'bug2',
    judul: 'Pengecekan peran di authorize() dihapus',
    jenis: 'menghapus pengecekan peran',
    berkas: 'src/middleware/authorize.ts',
    asli: 'if (!req.user || !roles.includes(req.user.role)) {',
    bug: 'if (!req.user) {',
  },
  {
    id: 'bug3',
    judul: 'POST /api/pengeluaran menjawab 200, bukan 201',
    jenis: 'mengubah kode status',
    berkas: 'src/routes/keuangan.routes.ts',
    asli: 'res.status(201).location(`/api/pengeluaran/${row.id}`)',
    bug: 'res.status(200).location(`/api/pengeluaran/${row.id}`)',
  },
];

const TES_LAMA = [
  'test/integration/auth.test.ts',
  'test/integration/jwt.test.ts',
  'test/integration/seed.test.ts',
  'test/integration/users.test.ts',
  'test/security/k1-k7.test.ts',
  'test/unit/rateLimit.test.ts',
];
const TES_LENGKAP = ['test/**/*.test.ts'];

/** Menjalankan node --test pada berkas tertentu dan mengurai ringkasannya. */
function jalankanTes(berkas: string[]): HasilUji {
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...berkas], {
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
    maxBuffer: 64 * 1024 * 1024,
  });
  const keluaran = run.stdout + run.stderr;
  const angka = (label: string) => Number(new RegExp(`^ℹ ${label} (\\d+)`, 'm').exec(keluaran)?.[1] ?? NaN);
  const gagal: HasilUji['gagal'] = [];
  const bagianGagal = keluaran.split('✖ failing tests:')[1] ?? '';
  const pola = /^test at (.+?):\d+:\d+\n✖ (.+?) \(\d/gm;
  for (const m of bagianGagal.matchAll(pola)) gagal.push({ berkas: m[1]!, nama: m[2]! });
  return { tests: angka('tests'), pass: angka('pass'), fail: angka('fail'), gagal, keluaran };
}

/** Mengganti teks asli dengan teks ber-bug; gagal bila teks asli tidak tepat satu kali. */
function sisipkan(bug: Bug): string {
  const isi = readFileSync(bug.berkas, 'utf8');
  if (isi.split(bug.asli).length !== 2) {
    throw new Error(`${bug.id}: teks asli harus muncul tepat sekali di ${bug.berkas}`);
  }
  writeFileSync(bug.berkas, isi.replace(bug.asli, bug.bug));
  return isi;
}

/** Ringkasan satu kali jalan tes dalam Markdown. */
function ringkas(judul: string, h: HasilUji, adaBug = true): string {
  const status = !adaBug
    ? h.fail === 0 ? 'semua lulus' : `${h.fail} gagal`
    : h.fail === 0 ? 'semua lulus, bug LOLOS' : `${h.fail} gagal, bug TERTANGKAP`;
  const daftar = h.gagal.map((g) => `  - \`${g.berkas}\`: ${g.nama}`).join('\n');
  return `- **${judul}**: ${h.pass}/${h.tests} lulus (${status})${daftar ? `\n${daftar}` : ''}`;
}

/** Waktu sekarang dalam format lokal yang mudah dibaca. */
function waktu(): string {
  return new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'medium' });
}

mkdirSync(HASIL, { recursive: true });
const md: string[] = [`# Hasil uji bug sengaja`, '', `Dijalankan: ${waktu()} · Node ${process.version}`, ''];

console.log('Sebelum bug: menjalankan tes lama dan tes lengkap...');
const lamaBersih = jalankanTes(TES_LAMA);
const lengkapBersih = jalankanTes(TES_LENGKAP);
writeFileSync(join(HASIL, '00-sebelum-bug.txt'), lengkapBersih.keluaran);
md.push('## Sebelum bug disisipkan', '', ringkas('38 tes lama (warisan Tugas 5)', lamaBersih, false), ringkas('Tes lengkap', lengkapBersih, false), '');
if (lamaBersih.fail || lengkapBersih.fail) throw new Error('Tes harus lulus semua sebelum bug disisipkan.');

for (const [i, bug] of BUGS.entries()) {
  console.log(`${bug.id}: ${bug.judul}`);
  const asli = sisipkan(bug);
  const pulihkan = () => writeFileSync(bug.berkas, asli);
  process.once('SIGINT', () => (pulihkan(), process.exit(130)));
  let lama: HasilUji;
  let lengkap: HasilUji;
  try {
    lama = jalankanTes(TES_LAMA);
    lengkap = jalankanTes(TES_LENGKAP);
  } finally {
    pulihkan();
    process.removeAllListeners('SIGINT');
  }
  writeFileSync(join(HASIL, `${String(i + 1).padStart(2, '0')}-${bug.id}-tes-lama.txt`), lama.keluaran);
  writeFileSync(join(HASIL, `${String(i + 1).padStart(2, '0')}-${bug.id}-tes-lengkap.txt`), lengkap.keluaran);
  md.push(
    `## ${bug.id.toUpperCase()}: ${bug.judul}`,
    '',
    `Jenis: ${bug.jenis} · Berkas: \`${bug.berkas}\``,
    '',
    '```diff',
    `- ${bug.asli}`,
    `+ ${bug.bug}`,
    '```',
    '',
    ringkas('38 tes lama (warisan Tugas 5)', lama),
    ringkas('Tes lengkap', lengkap),
    '',
  );
  console.log(`  tes lama ${lama.fail} gagal, tes lengkap ${lengkap.fail} gagal`);
}

const sesudah = jalankanTes(TES_LENGKAP);
writeFileSync(join(HASIL, '99-setelah-dipulihkan.txt'), sesudah.keluaran);
md.push('## Setelah kode dipulihkan', '', ringkas('Tes lengkap', sesudah, false), '');
writeFileSync(join(HASIL, 'ringkasan-bug.md'), md.join('\n'));
console.log(`Selesai. Ringkasan: ${join(HASIL, 'ringkasan-bug.md')}`);
