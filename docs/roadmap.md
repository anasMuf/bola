# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       | Menang sebelumnya |
| ------------------ | ------ | ----- | ---- | --------- | ----------------- |
| sama               | 45%    | 42%   | 13%  | 3735-3707 | 41%               |
| anticipation       | 72%    | 21%   | 7%   | 5438-2231 | 72%               |
| stamina            | 66%    | 23%   | 11%  | 4656-2720 | 68%               |
| shooting           | 64%    | 26%   | 11%  | 4581-2662 | 60%               |
| dribbling          | 63%    | 28%   | 10%  | 4710-2783 | 67%               |
| speed              | 61%    | 28%   | 11%  | 4650-2898 | 63%               |
| acceleration       | 61%    | 29%   | 11%  | 4550-3009 | 64%               |
| agility            | 60%    | 28%   | 12%  | 4558-2891 | 61%               |
| decision           | 56%    | 34%   | 10%  | 4114-3439 | 54%               |
| firstTouch         | 55%    | 33%   | 12%  | 4281-2972 | 60%               |
| tackling           | 55%    | 33%   | 12%  | 4271-3176 | 54%               |
| strength           | 55%    | 32%   | 14%  | 4420-3103 | 57%               |
| composure          | 53%    | 36%   | 11%  | 4115-3314 | 52%               |
| passing            | 48%    | 39%   | 14%  | 4104-3382 | 47%               |
| positioning        | 47%    | 42%   | 11%  | 3941-3428 | 50%               |
| vision             | 47%    | 42%   | 11%  | 3927-3587 | 44%               |

Cara membacanya:

- Kolom "sebelumnya" adalah hasil sebelum rekan harus menjemput operan yang melenceng.
- Pembanding `sama` pada putaran ini 45% menang, 42% kalah (selisih gol +28). Putaran sebelumnya
  41% dan 46% (selisih gol -216).
- **Passing sedikit lebih terasa**: 48% menang, 39% kalah, selisih gol +722 (sebelumnya +204).
- **Vision masih lemah**: 47% menang, 42% kalah, selisih gol +340 (sebelumnya +115).
- Positioning: 47% menang, 42% kalah, selisih gol +513 (sebelumnya +761).
- Paling berpengaruh: Anticipation, Stamina, Shooting, Dribbling.
- Pembanding yang tidak persis 50:50 adalah kebisingan; uji 2.000 pertandingan tim identik
  sebelumnya tidak menunjukkan bias sisi yang berarti.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Jangkauan menerima operan

Sebelumnya rekan bisa mengambil operan yang meluncur dari jarak 1,25 sampai 1,5 m, padahal operan
AI rata-rata hanya sekitar 2 m, sehingga operan yang melenceng tetap sampai. Sekarang jangkauannya
0,7 m, sama dengan lawan (`TUNING.pass.flightReach`).

Uji terpisah 1.000 pertandingan, Passing 90 vs 40 pada seed yang sama:

| Jangkauan rekan | Menang | Kalah |
| --------------- | ------ | ----- |
| 1,25 - 1,5 m    | 44,6%  | 41,5% |
| 0,7 m (dipakai) | 48,7%  | 38,7% |
| 0,55 m          | 54,2%  | 33,3% |

0,55 m paling berpengaruh, tetapi tidak dipakai: hampir harus menyentuh badan dan rekan menjadi
lebih sulit menerima daripada lawan memotong.

## Operan dan penjagaan AI

Pada simulasi di atas terjadi sekitar 16 operan per menit. Sebanyak 72% dikuasai lagi oleh tim
pengumpan; angka ini termasuk pengumpan yang memungut bolanya sendiri.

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
