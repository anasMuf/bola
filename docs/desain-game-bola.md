# Game bola sendiri: ringkasan desain dan status

## Gagasan

- Tidak ada level kesulitan. Sulit atau mudah datang dari atribut pemain dan lawan yang dipilih.
- Mirip Football Manager, tetapi pertandingannya dikendalikan langsung (nantinya seluruh tim).
- Pelatih punya atribut taktik dan mental yang bisa mengangkat atau menurunkan pemain sesuai kecocokan.
- Pemain punya atribut teknik (GK / outfield), mental, dan fisik.

## Status (28 November 2026)

- Prototipe 1v1 arena latihan: gerak, dribble, tembak, tekel, bayangi, press, lindungi bola, awareness, stamina, AI.
- 12 atribut: Dribbling, First touch, Shooting, Tackling, Speed, Acceleration, Agility, Strength, Stamina, Anticipation, Composure, Decision (hanya AI).
- Demo: https://claude.ai/artifact/HHqzrkYzGKaZ5ZX4oWynAt
- Repo: branch main (commit 432d7be) dan feat/stamina-top-speed (commit b4a4e0c), belum di-merge.

## Temuan simulasi AI lawan AI (satu atribut 90 vs 40, 300 pertandingan)

- Pembanding tanpa selisih: menang 43%, kalah 45%.
- Paling berpengaruh: Shooting (65%), Dribbling (64%), Speed (63%), First touch (62%),
  Decision (62%), Acceleration (60%), Strength (57%).
- Berpengaruh sedang: Stamina (55%), Agility (51%), Composure (50%), Tackling (50%),
  Anticipation (48%).
- Semua atribut kini memberi keunggulan. Anticipation tidak lagi terbalik, Shooting berpengaruh,
  Composure bekerja saat menembak dalam tekanan, dan Strength ikut menentukan adu badan saat press.

## Roadmap

1. A lanjutan: rasa main dari uji coba. Ketidakseimbangan atribut pada AI sudah diperbaiki
   (Anticipation, Shooting, Composure, Strength).
2. B: 2v2, operan, Vision.
3. C: pelatih dan kecocokan pemain, pilih tim lawan.
4. D: backend Hono, Prisma, PostgreSQL, Zod, Hono RPC client.
