# Game bola sendiri: ringkasan desain dan status

## Gagasan

- Tidak ada level kesulitan. Sulit atau mudah datang dari atribut pemain dan lawan yang dipilih.
- Mirip Football Manager, tetapi pertandingannya dikendalikan langsung (nantinya seluruh tim).
- Pelatih punya atribut taktik dan mental yang bisa mengangkat atau menurunkan pemain sesuai kecocokan.
- Pemain punya atribut teknik (GK / outfield), mental, dan fisik.

## Status (28 November 2026)

- Prototipe 2v2 arena latihan (dalam pengembangan): gerak, dribble, tembak, operan, tekel,
  bayangi, press, lindungi bola, awareness, stamina, out, kickoff, pause, dan AI per pemain.
- 13 atribut: Dribbling, First touch, Shooting, Tackling, Speed, Acceleration, Agility,
  Strength, Stamina, Anticipation, Vision, Composure, Decision (hanya AI).
- Demo: https://claude.ai/artifact/HHqzrkYzGKaZ5ZX4oWynAt
- Repo: branch `main`.

## Temuan simulasi AI lawan AI (satu atribut 90 vs 40, 300 pertandingan)

- Pembanding tanpa selisih: menang 47%, kalah 42%, seri 11%.
- Paling berpengaruh: Shooting (73%), First touch (62%), Anticipation (61%), Stamina (59%),
  Dribbling (58%), Agility (56%).
- Berpengaruh sedang: Acceleration (54%), Strength (54%), Composure (54%), Decision (53%),
  Tackling (52%), Speed (52%), Vision (51%).
- Shooting masih dominan (73%), tetapi turun dari 80% setelah AI rekan menjaga jalur.
- Vision paling lemah (+4); AI baru mengoper pada situasi tertentu.
- Simulasi kini 2v2: satu atribut dibuat 90 vs 40 pada kedua pemain tim itu.

## Roadmap

1. A lanjutan: rasa main dari uji coba. Ketidakseimbangan atribut pada AI sudah diperbaiki
   (Anticipation, Shooting, Composure, Strength).
2. B: 2v2, operan, Vision. Aturan dasar (out, kickoff, pilihan tim, pause) sudah masuk;
   data model 4 pemain dan operan berikutnya.
3. C: pelatih dan kecocokan pemain, pilih tim lawan.
4. D: backend Hono, Prisma, PostgreSQL, Zod, Hono RPC client.
