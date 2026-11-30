# Arsitektur

```
keyboard ─┐
          ├─> Input[4] ─> step(state, [h0, h1, a0, a1], dt) ─> MatchState ─> canvas + HUD
AI think ─┘
```

## Aturan utama

- `step` murni: state lama tidak diubah. Berjalan tetap 60 Hz. Satuan engine adalah meter.
- AI hanya menghasilkan `Input`, jadi tunduk pada fisika yang sama dengan manusia.
  AI hanya tahu posisi lawan yang terakhir disadarinya.
- Engine tidak mengenal DOM atau React. Renderer yang mengubah meter menjadi piksel.
- Angka yang mengatur rasa main dikumpulkan di `config/`, bukan di dalam sistem.

## `packages/engine/src`

| Folder / berkas        | Isi                                                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `step.ts`              | Urutan satu frame                                                                                                                                              |
| `config/`              | `tuning.ts` (angka dasar), `stats.ts` (atribut ke fisika)                                                                                                      |
| `entities/`            | Atribut, bola, pemain, pertandingan (`cloneMatch` harus menyalin field bersarang baru)                                                                         |
| `systems/`             | movement, stamina, action (dribble, tembak), aim, touch, pass, tackle, defend, contact, ball, possession, restart, awareness, switching (kendali manusia), rng |
| `ai/brain.ts`          | Keputusan AI per pemain                                                                                                                                        |
| `sim/` (di luar `src`) | Simulasi keseimbangan                                                                                                                                          |

Urutan frame: waktu dan bacaan bola, tekel atau gerak, stamina, adu badan, jarak restart, tembak
atau operan, hasil tekel dan press, penguasaan bola, gerak bola, tumbukan, gol atau bola keluar.

## `apps/web/src`

| Folder                 | Isi                                          |
| ---------------------- | -------------------------------------------- |
| `app/`, `routes/`      | Router (history di memori) dan tipe konteks  |
| `features/match/`      | Loop pertandingan, input, gambar canvas, HUD |
| `features/attributes/` | Slider dan preset atribut                    |

## Menambah atribut

1. `entities/attributes.ts`: daftar kelompok dan `createAttributes`.
2. `config/stats.ts`: pemetaan nilai ke angka fisika.
3. Pakai di sistem terkait, tambahkan tes.
4. `attribute-panel.tsx`: label.
