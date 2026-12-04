# AGENTS.md

Panduan untuk agent yang bekerja di repo **Bola** — game sepak bola 2v2 arena latihan.
Dokumentasi produk ada di `docs/` (bahasa Indonesia). Berkas ini fokus pada hal yang
dibutuhkan agent agar tidak menebak.

## Ringkasan

- Monorepo pnpm. Dua paket: `packages/engine` (logika, TypeScript murni) dan
  `apps/web` (React 19 + canvas).
- Prinsip desain: **tidak ada level kesulitan**. Sulit/mudah datang dari atribut.
- Satuan engine: **meter dan detik**. Engine tidak mengenal DOM/React.

## Tech stack

- Node 22, pnpm 10, TypeScript 7 (`strict`, `noUncheckedIndexedAccess`,
  `verbatimModuleSyntax`), Vite 8, Vitest 5, Biome 2.6.
- Web: React 19, TanStack Router (memory history), Jotai, Tailwind 4.

## Perintah

| Perintah         | Fungsi                                                          |
| ---------------- | --------------------------------------------------------------- |
| `pnpm dev`       | Jalankan game                                                   |
| `pnpm test`      | Tes engine (Vitest)                                             |
| `pnpm typecheck` | `tsc` semua paket                                               |
| `pnpm lint`      | `biome check .`                                                 |
| `pnpm format`    | `biome check --write .`                                         |
| `pnpm build`     | Build web                                                       |
| `pnpm sim`       | Simulasi keseimbangan (sekitar 30 menit)                        |
| `pnpm sim:cepat` | Simulasi cepat, hasil kasar (maksimal 1 menit)                  |
| `pnpm sim:aksi`  | Ujian aksi per atribut dari catatan kejadian (sekitar 70 detik) |

Paket tunggal: `pnpm --filter @bola/engine test`, `pnpm --filter @bola/web typecheck`.

## Struktur

```text
packages/engine/src
  step.ts            # urutan satu frame, murni
  config/tuning.ts   # semua angka "rasa main"
  config/stats.ts    # statsOf(): atribut 1-99 -> angka fisika
  entities/          # attributes, ball, player, match (cloneMatch)
  systems/           # movement, stamina, action, aim, touch, pass, tackle, defend,
                     # contact, ball, possession, restart, awareness, rng
  ai/brain.ts        # think(): AI hanya menghasilkan Input
  *.test.ts          # tes di samping sumber
packages/engine/sim  # balance.ts + balance-*.sim.ts (di luar src)
apps/web/src
  app/, routes/      # router dan tipe konteks
  features/match/    # loop, input keyboard, render canvas, HUD
  features/attributes/ # slider dan preset atribut
```

## Aturan engine (jangan dilanggar)

- `step` **murni**: state lama tidak diubah. Tambah field bersarang baru di `Player`
  berarti **wajib** menyalinnya di `cloneMatch` (`entities/match.ts`).
- Urutan satu frame ada di `step.ts`; perubahan urutan mengubah rasa main.
- AI hanya menghasilkan `Input` dan hanya tahu posisi lawan yang terakhir disadarinya
  (`AiMemory.seen`). Jangan beri AI akses state tersembunyi.
- Angka pengatur rasa main masuk `config/`, bukan ditanam di sistem.
- Satu-satunya acak adalah sebaran tembakan dan galat operan, memakai `state.seed` (Park-Miller,
  bisa diulang). Jangan pakai `Math.random`.
- Deteksi gol memakai posisi `y` bola saat memotong garis gawang (`systems/ball.ts`).

## Konvensi kode

- Named export. Komponen React boleh `export function`.
- Impor relatif tanpa ekstensi; tipe lewat `import type`.
- Nama domain dan komentar dalam **bahasa Indonesia** (`pemain`, `gawang`, `tekel`);
  nama API/kode dalam bahasa Inggris.
- Biome: 2 spasi, **maksimal 100 kolom**, kutip tunggal, tanpa titik koma.
- Tes Vitest diletakkan bersebelahan: `foo.test.ts`. Helper di `src/test-utils.ts`
  (`soloMatch()`).
- Gaya tipe: `type` (bukan `interface`), objek literal, `as const` untuk konstanta.

## Menambah / mengubah atribut

1. `entities/attributes.ts`: masukkan ke `ATTRIBUTE_GROUPS` dan `createAttributes`.
2. `config/stats.ts`: petakan ke angka fisika.
3. Pakai di sistem terkait, tambahkan tes di `*.test.ts`.
4. `features/attributes/components/attribute-panel.tsx`: tambahkan label.

## Batasan

- Jangan menambah dependency tanpa alasan jelas; engine harus tetap tanpa DOM/Node.
- Jangan mengubah skema `MatchState` tanpa memperbarui `cloneMatch` dan tes.
- Jangan memakai `Math.random` di engine.
- Jangan menurunkan tes/`typecheck`/`lint` demi "hijau".
- **Jangan melakukan `git commit` atau `git push` otomatis.** Tunggu instruksi eksplisit dari
  pengguna sebelum membuat commit, push, merge, atau membuat branch baru.
- `pnpm sim:cepat` harus selesai maksimal 1 menit pada mesin 2 core. Jika lewat, percepat engine
  atau kurangi jumlah pertandingannya. Pengukuran tambahan juga dibatasi 1 menit.
- Atribut dinilai dari **apa yang terjadi saat pemain beraksi** (`pnpm sim:aksi`, `sim/aksi.ts`: akurasi
  operan, tembakan on target, tekel menang, dan seterusnya), bukan dari menang atau kalah. Skor
  akhir terlalu bising dan terpengaruh gaya main. Atribut baru atau yang diubah perlu satu ujian aksi
  di `PLAN`. Catatan kejadian ada di `src/events.ts` dan hanya ditulis jika `step` diberi `log`.
- Setelah mengubah keseimbangan angka, pakai tes skenario dan `pnpm sim:cepat`. Simulasi penuh
  `pnpm sim` (sekitar 30 menit) hanya jika pengguna memintanya; setelah itu perbarui
  `docs/roadmap.md` bila hasilnya berubah.

## Masalah yang sedang dibuka

Lihat `docs/roadmap.md` dan `docs/2v2.md`. Tahap 2v2 1 sampai 5 sudah masuk (terakhir: ganti
pemain dan HUD). Berikutnya: umpan balik uji main, lalu pass keseimbangan (Anticipation paling
dominan; Passing, Positioning, dan Vision masih lemah).
