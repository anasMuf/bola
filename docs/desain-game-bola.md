# Game bola sendiri: ringkasan desain dan status

## Gagasan

- Tidak ada level kesulitan. Sulit atau mudah datang dari atribut pemain dan lawan yang dipilih.
- Mirip Football Manager, tetapi pertandingannya dikendalikan langsung (nantinya seluruh tim).
- Pelatih punya atribut taktik dan mental yang bisa mengangkat atau menurunkan pemain sesuai kecocokan.
- Pemain punya atribut teknik (GK / outfield), mental, dan fisik.

## Status (30 November 2026)

- Prototipe 2v2 / 3v2 arena latihan (dalam pengembangan; tampilan web 3 biru lawan 2 merah,
  tiang gawang memantul, bola out mengembalikan semua pemain ke posisi awal): gerak, dribble, tembak, operan, tekel,
  bayangi, press, lindungi bola, awareness, stamina, out, kickoff, pause, ganti pemain, dan AI
  per pemain.
- 17 atribut: Dribbling, First touch, Passing, Shooting, Tackling, Speed, Acceleration, Agility,
  Strength, Stamina, Anticipation, Positioning (hanya AI), Off the ball (hanya AI), Vision, Composure, Decision (hanya AI), Flair.
- Demo lama (masih 1v1): https://claude.ai/artifact/HHqzrkYzGKaZ5ZX4oWynAt
- Repo: https://github.com/anasMuf/bola

## Temuan simulasi

Lihat `docs/roadmap.md`. Ringkasnya: sekitar 16 operan per menit. Anticipation paling berpengaruh,
Off the ball
terasa sedang, sedangkan Passing, Positioning, dan Vision masih lemah.

## Roadmap

1. B: 2v2. Tahap 1 sampai 5 sudah masuk; berikutnya uji main, Flair, dan pass keseimbangan.
2. C: pelatih dan kecocokan pemain, pilih tim lawan.
3. D: backend Hono, Prisma, PostgreSQL, Zod, Hono RPC client.
