# Bola: arena latihan 2v2 dan 3v2

Prototipe game bola yang pemainnya dikendalikan langsung. Prinsipnya: **tidak ada level kesulitan**.
Sulit atau mudahnya pertandingan datang dari atribut pemain dan lawan yang dipilih.

Isi saat ini: 3 lawan 2 (biru 3, merah 2; engine mendukung jumlah lain, tes dan sim memakai 2v2)
di setengah lapangan asli (52,5 x 68 m, gawang besar 7,32 m, tanpa kiper, tiang memantulkan bola).
Biru menyerang gawang besar; merah bertahan dan, jika merebut bola, menyerang salah satu dari dua
gawang kecil (3 m) di garis tengah. Tidak ada papan skor. Fitur lain: dribble,
tembakan, operan, tekel, press, lindungi bola, awareness, stamina, 17 atribut, dan AI per pemain.
Manusia bisa berganti pemain; kendali pindah otomatis ke penerima bola.

## Menjalankan

Butuh Node 22 dan pnpm 10.

```bash
pnpm install   # sekaligus mengaktifkan husky jika folder sudah berupa repo git
pnpm dev
```

| Perintah                    | Fungsi                                           |
| --------------------------- | ------------------------------------------------ |
| `pnpm dev`                  | Jalankan game                                    |
| `pnpm test`                 | Tes engine                                       |
| `pnpm typecheck`            | Periksa tipe                                     |
| `pnpm lint` / `pnpm format` | Biome                                            |
| `pnpm build`                | Build web                                        |
| `pnpm sim`                  | Simulasi keseimbangan atribut (sekitar 30 menit) |
| `pnpm sim:cepat`            | Simulasi cepat, hasil kasar (maksimal 1 menit)   |
| `pnpm sim:aksi`             | Ujian aksi per atribut dari catatan kejadian     |

Pre-commit (Husky) menjalankan Biome pada berkas yang di-stage, lalu typecheck.

## Struktur

- `packages/engine`: logika permainan, TypeScript murni tanpa DOM.
- `apps/web`: renderer canvas, input keyboard, dan HUD (React, TanStack Router, Jotai, Tailwind).

## Dokumentasi

- [Cara bermain](docs/gameplay.md)
- [Atribut dan stamina](docs/atribut.md)
- [Arsitektur](docs/arsitektur.md)
- [Keseimbangan dan roadmap](docs/roadmap.md)
- [Rencana 2v2](docs/2v2.md)

Fisika tendangan: [docs/fisika-tendangan.md](docs/fisika-tendangan.md). Bertahan sebagai unit: [docs/bertahan.md](docs/bertahan.md).
