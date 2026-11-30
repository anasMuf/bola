# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       | Menang sebelumnya |
| ------------------ | ------ | ----- | ---- | --------- | ----------------- |
| sama               | 45%    | 41%   | 14%  | 3913-3846 | 43%               |
| anticipation       | 71%    | 21%   | 9%   | 5583-2391 | 68%               |
| stamina            | 68%    | 23%   | 9%   | 5069-2766 | 66%               |
| dribbling          | 67%    | 25%   | 8%   | 5484-2629 | 68%               |
| speed              | 64%    | 29%   | 7%   | 5135-3001 | 61%               |
| shooting           | 63%    | 26%   | 11%  | 4798-2769 | 64%               |
| firstTouch         | 60%    | 31%   | 10%  | 4653-2891 | 63%               |
| agility            | 60%    | 29%   | 11%  | 4913-2933 | 63%               |
| acceleration       | 59%    | 32%   | 9%   | 4794-3247 | 58%               |
| tackling           | 57%    | 31%   | 12%  | 4744-3029 | 58%               |
| decision           | 56%    | 33%   | 11%  | 4346-3436 | 53%               |
| strength           | 55%    | 33%   | 12%  | 4597-3136 | 56%               |
| composure          | 52%    | 35%   | 13%  | 4361-3290 | 55%               |
| positioning        | 51%    | 39%   | 11%  | 4303-3545 | 45%               |
| vision             | 48%    | 38%   | 14%  | 4263-3482 | 51%               |

Cara membacanya:

- Kolom "sebelumnya" adalah hasil sebelum penjaga bisa mundur menjadi pelapis.
- **Positioning kini terasa**: 51% menang, 39% kalah (sebelumnya 45% dan 45%), selisih gol +758.
  Pembanding `sama` pada putaran ini 45% dan 41%, selisih gol +67.
- Vision: 48% menang, 38% kalah, selisih gol +781. Persentase menangnya turun dari 51%, masih
  dalam rentang kebisingan.
- Paling berpengaruh: Anticipation, Stamina, Dribbling.
- Gol sekitar 7,8 per pertandingan (sebelumnya 8,2).
- Uji sebelum memilih cara ini: mengantisipasi gerak lawan yang dijaga dan memotong operan tidak
  memberi hasil yang jelas, sehingga tidak dipakai.
- Pembanding yang tidak persis 50:50 adalah kebisingan; uji 2.000 pertandingan tim identik
  sebelumnya tidak menunjukkan bias sisi yang berarti.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Operan dan penjagaan AI

Pada simulasi di atas terjadi sekitar 13 operan per menit, 77% sampai ke rekan (sebelum penjaga
menutup jalur sekitar 17 dan 81%).

- Rekan tanpa bola mencari titik dengan jalur paling terbuka.
- Lawan dianggap menutup jalur jika diperkirakan lewat dalam 0,75 m dari jalur.
- Pembawa mengoper saat ditekan, atau setelah 0,5 detik bila rekan lebih maju.
- Penjaga tanpa bola berdiri di antara bola dan lawan yang dijaga; Positioning menentukan
  seberapa tepat.
- Jika penekan terlewati, penjaga mundur ke antara bola dan gawang sendiri.

Diukur pada 200 pertandingan semua Positioning 65, sebelum dan sesudah menutup jalur (belum
termasuk pelapis):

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
