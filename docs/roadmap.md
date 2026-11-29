# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       | Menang sebelumnya |
| ------------------ | ------ | ----- | ---- | --------- | ----------------- |
| sama               | 43%    | 43%   | 14%  | 4167-4046 | 42%               |
| anticipation       | 68%    | 23%   | 8%   | 5794-2797 | 68%               |
| dribbling          | 68%    | 24%   | 8%   | 5987-2720 | 64%               |
| stamina            | 66%    | 24%   | 11%  | 5353-3068 | 63%               |
| shooting           | 64%    | 26%   | 10%  | 5187-2874 | 59%               |
| firstTouch         | 63%    | 28%   | 9%   | 5317-2968 | 61%               |
| agility            | 63%    | 28%   | 9%   | 5313-3146 | 55%               |
| speed              | 61%    | 30%   | 8%   | 5295-3354 | 59%               |
| tackling           | 58%    | 32%   | 10%  | 4977-3356 | 52%               |
| acceleration       | 58%    | 34%   | 7%   | 4996-3629 | 53%               |
| strength           | 56%    | 34%   | 10%  | 4978-3363 | 50%               |
| composure          | 55%    | 35%   | 11%  | 4681-3536 | 53%               |
| decision           | 53%    | 35%   | 12%  | 4630-3798 | 49%               |
| vision             | 51%    | 39%   | 10%  | 4595-3714 | 44%               |
| positioning        | 45%    | 45%   | 10%  | 4223-3970 | belum ada         |

Cara membacanya:

- Kolom "sebelumnya" adalah hasil sebelum penjaga menutup jalur operan.
- **Vision mulai terasa**: 51% menang, 8 poin di atas pembanding (sebelumnya 2 poin).
- **Positioning 90 vs 40 belum terasa** (45% menang, 45% kalah). Pada uji terpisah 99 melawan 1
  (400 pertandingan, sebagian besar rentang yang tidak dipakai pemain wajar) hasilnya 53% menang,
  37% kalah.
- Paling berpengaruh: Anticipation, Dribbling, Stamina, Shooting.
- Gol naik (sekitar 7,0 menjadi 8,2 per pertandingan) dan seri berkurang.
- Pembanding yang tidak persis 50:50 adalah kebisingan; uji 2.000 pertandingan tim identik
  sebelumnya tidak menunjukkan bias sisi yang berarti.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Operan dan penjagaan AI

Pada simulasi di atas terjadi sekitar 13 operan per menit, 76% sampai ke rekan (sebelumnya
sekitar 17 dan 81%).

- Rekan tanpa bola mencari titik dengan jalur paling terbuka.
- Lawan dianggap menutup jalur jika diperkirakan lewat dalam 0,75 m dari jalur.
- Pembawa mengoper saat ditekan, atau setelah 0,5 detik bila rekan lebih maju.
- Penjaga tanpa bola berdiri di antara bola dan lawan yang dijaga; Positioning menentukan
  seberapa tepat.

Diukur pada 200 pertandingan semua Positioning 65, sebelum dan sesudah:

| Ukuran                                  | Sebelum | Sesudah |
| --------------------------------------- | ------- | ------- |
| Penjaga dalam 1,5 m dari lawan dijaga   | 44%     | 30%     |
| Jarak rata-rata penjaga ke lawan dijaga | 2,15 m  | 2,5 m   |
| Penjaga tepat di jalur (dalam 0,75 m)   | 13%     | 10%     |

Waktu di jalur tidak naik walau penjaga mengincar jalur. Dugaan (belum dibuktikan): rekan pembawa
bergeser mencari jalur terbuka lebih cepat daripada penjaga mengikutinya. Penjaga yang lebih jauh
dari gawang juga membuat gol bertambah.

## Roadmap

| Tahap         | Isi                                                                         | Status                      |
| ------------- | --------------------------------------------------------------------------- | --------------------------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai                     |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai                     |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi)          |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan (lihat `docs/2v2.md`)                | Sebagian (AI rekan selesai) |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana                     |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana                     |
