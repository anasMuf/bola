# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       |
| ------------------ | ------ | ----- | ---- | --------- |
| sama               | 42%    | 44%   | 14%  | 3498-3537 |
| anticipation       | 68%    | 22%   | 11%  | 5127-2338 |
| dribbling          | 64%    | 26%   | 11%  | 4496-2640 |
| stamina            | 63%    | 24%   | 13%  | 4367-2708 |
| firstTouch         | 61%    | 27%   | 13%  | 4246-2674 |
| shooting           | 59%    | 27%   | 14%  | 4046-2736 |
| speed              | 59%    | 30%   | 11%  | 4201-2873 |
| agility            | 55%    | 32%   | 13%  | 4005-3008 |
| acceleration       | 53%    | 35%   | 12%  | 3651-3300 |
| composure          | 53%    | 32%   | 15%  | 3914-3049 |
| tackling           | 52%    | 33%   | 14%  | 3943-3009 |
| strength           | 50%    | 38%   | 13%  | 3791-3124 |
| decision           | 49%    | 35%   | 16%  | 3724-3241 |
| vision             | 44%    | 43%   | 14%  | 3667-3336 |

Cara membacanya:

- Shooting tidak lagi dominan.
- Paling berpengaruh: Anticipation, Dribbling, Stamina, First touch.
- **Vision masih hampir tidak terasa.** Diukur terpisah pada 400 pertandingan, operan Vision 90
  sampai 82% dan Vision 40 sampai 81%, dengan jumlah operan hampir sama (8,7 dan 8,9 per menit).
- Pembanding yang tidak persis 50:50 adalah kebisingan; uji 2.000 pertandingan tim identik
  sebelumnya tidak menunjukkan bias sisi yang berarti.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Operan AI

Pada simulasi di atas terjadi sekitar 17 operan per menit, 81% sampai ke rekan (sebelum perbaikan
ini sekitar 1 per menit). Yang membuatnya berjalan:

- rekan tanpa bola mencari titik dengan jalur paling terbuka;
- lawan dianggap menutup jalur jika diperkirakan lewat dalam 0,75 m dari jalur;
- pembawa mengoper saat ditekan, atau setelah 0,5 detik bila rekan lebih maju.

Kemungkinan penyebab Vision belum terasa: operan pendek mudah berhasil bagi siapa pun, karena
lawan jarang sengaja menutup jalur dan penerima menjemput bola yang melenceng.

## Roadmap

| Tahap         | Isi                                                                         | Status                      |
| ------------- | --------------------------------------------------------------------------- | --------------------------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai                     |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai                     |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi)          |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan (lihat `docs/2v2.md`)                | Sebagian (AI rekan selesai) |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana                     |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana                     |
