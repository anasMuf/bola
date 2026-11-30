# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       | Menang sebelumnya |
| ------------------ | ------ | ----- | ---- | --------- | ----------------- |
| sama               | 41%    | 46%   | 14%  | 3678-3894 | 45%               |
| anticipation       | 72%    | 20%   | 9%   | 5492-2399 | 71%               |
| stamina            | 68%    | 23%   | 9%   | 4924-2709 | 68%               |
| dribbling          | 67%    | 24%   | 9%   | 5347-2536 | 67%               |
| acceleration       | 64%    | 29%   | 8%   | 4924-2985 | 59%               |
| speed              | 63%    | 29%   | 8%   | 4867-3008 | 64%               |
| agility            | 61%    | 29%   | 10%  | 4668-2995 | 60%               |
| firstTouch         | 60%    | 30%   | 11%  | 4670-2785 | 60%               |
| shooting           | 60%    | 28%   | 12%  | 4467-2837 | 63%               |
| strength           | 57%    | 33%   | 11%  | 4578-3114 | 55%               |
| tackling           | 54%    | 33%   | 13%  | 4351-3224 | 57%               |
| decision           | 54%    | 34%   | 12%  | 4122-3548 | 56%               |
| composure          | 52%    | 33%   | 15%  | 4183-3369 | 52%               |
| positioning        | 50%    | 40%   | 10%  | 4150-3389 | 51%               |
| passing            | 47%    | 41%   | 11%  | 3902-3698 | belum ada         |
| vision             | 44%    | 43%   | 12%  | 3815-3700 | 48%               |

Cara membacanya:

- Kolom "sebelumnya" adalah hasil sebelum Passing dipisah dari Vision.
- Pembanding `sama` pada putaran ini 41% menang, 46% kalah (selisih gol -216). Bandingkan baris
  lain dengan angka itu.
- **Passing masih lemah**: 47% menang, 41% kalah, selisih gol +204.
- **Vision kembali lemah** setelah akurasi operan pindah ke Passing: 44% menang, 43% kalah,
  selisih gol +115 (sebelumnya +781).
- Positioning bertahan di 50% menang, 40% kalah.
- Paling berpengaruh: Anticipation, Stamina, Dribbling.
- Uji terpisah Passing (1.000 pertandingan): hanya akurasi 45,8% vs 42,0% menang, hanya kecepatan
  44,6% vs 42,6%. Operan sampai hampir tidak berubah. Dugaan (belum dibuktikan): penerima
  menjemput bola yang melenceng, sehingga galat arah jarang menggagalkan operan.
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
