# Bola: arena latihan 1v1

Prototipe game bola yang pemainnya dikendalikan langsung. Prinsipnya: **tidak ada level kesulitan**.
Sulit atau mudahnya pertandingan datang dari atribut pemain dan lawan yang dipilih.

Isi saat ini: 1 lawan 1 di lapangan kecil (20 x 12 m, gawang 1,5 m, tanpa kiper), dribble,
tembakan, tekel, press, lindungi bola, awareness, stamina, 12 atribut, dan lawan AI.

## Menjalankan

Butuh Node 22 dan pnpm 10.

```bash
pnpm install   # sekaligus mengaktifkan husky jika folder sudah berupa repo git
pnpm dev
```

| Perintah                    | Fungsi                                         |
| --------------------------- | ---------------------------------------------- |
| `pnpm dev`                  | Jalankan game                                  |
| `pnpm test`                 | Tes engine                                     |
| `pnpm typecheck`            | Periksa tipe                                   |
| `pnpm lint` / `pnpm format` | Biome                                          |
| `pnpm build`                | Build web                                      |
| `pnpm sim`                  | Simulasi keseimbangan atribut (beberapa menit) |

Pre-commit (Husky) menjalankan Biome pada berkas yang di-stage, lalu typecheck.

## Struktur

- `packages/engine`: logika permainan, TypeScript murni tanpa DOM.
- `apps/web`: renderer canvas, input keyboard, dan HUD (React, TanStack Router, Jotai, Tailwind).

## Dokumentasi

- [Cara bermain](docs/gameplay.md)
- [Atribut dan stamina](docs/atribut.md)
- [Arsitektur](docs/arsitektur.md)
- [Keseimbangan dan roadmap](docs/roadmap.md)
