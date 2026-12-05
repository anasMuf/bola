# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 1.000 pertandingan 1 menit per baris, dijalankan paralel (sekitar
setengah jam pada 2 core). Atribut dasar acak (45 sampai 85) dan sama untuk kedua tim, lalu satu
atribut dibuat 90 melawan 40 pada kedua pemain tim itu. Baris `sama` adalah pembanding tanpa
selisih. Selisih sampai sekitar 4 poin persen masih bisa berupa kebisingan.

> Tabel ini dibuat **sebelum** press, cover, balance dan blok bertahan. Simulasi penuh belum
> diulang.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       | Menang sebelumnya |
| ------------------ | ------ | ----- | ---- | --------- | ----------------- |
| sama               | 44%    | 43%   | 13%  | 3655-3691 | 45%               |
| anticipation       | 73%    | 19%   | 8%   | 5466-2280 | 72%               |
| stamina            | 67%    | 24%   | 10%  | 4713-2730 | 66%               |
| acceleration       | 62%    | 29%   | 9%   | 4654-2860 | 61%               |
| shooting           | 62%    | 26%   | 12%  | 4432-2688 | 64%               |
| agility            | 61%    | 29%   | 10%  | 4664-2873 | 60%               |
| dribbling          | 60%    | 28%   | 12%  | 4497-2864 | 63%               |
| speed              | 59%    | 31%   | 10%  | 4569-2930 | 61%               |
| tackling           | 55%    | 34%   | 11%  | 4235-3159 | 55%               |
| composure          | 55%    | 33%   | 12%  | 4238-3152 | 53%               |
| decision           | 55%    | 34%   | 12%  | 4063-3402 | 56%               |
| strength           | 54%    | 34%   | 12%  | 4203-3125 | 55%               |
| firstTouch         | 53%    | 37%   | 10%  | 4157-3042 | 55%               |
| passing            | 50%    | 39%   | 11%  | 3984-3414 | 48%               |
| offTheBall         | 50%    | 37%   | 13%  | 3681-3334 | belum ada         |
| positioning        | 48%    | 40%   | 12%  | 4090-3436 | 47%               |
| vision             | 48%    | 40%   | 12%  | 3920-3430 | 47%               |

Cara membacanya:

- Kolom "sebelumnya" adalah hasil sebelum atribut Off the ball ditambahkan.
- Pembanding `sama` pada putaran ini 44% menang, 43% kalah (selisih gol -36).
- **Off the ball terasa sedang**: 50% menang, 37% kalah, selisih gol +347.
- Passing 50% dan 39%, Vision 48% dan 40%, Positioning 48% dan 40%: semuanya masih lemah.
- Paling berpengaruh: Anticipation, Stamina, Shooting, Acceleration.
- Pembanding yang tidak persis 50:50 adalah kebisingan; uji 2.000 pertandingan tim identik
  sebelumnya tidak menunjukkan bias sisi yang berarti.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Mencari ruang

Off the ball mengatur bobot lawan (jalur operan dan kelonggaran) saat rekan memilih titik. Pada
nilai 65 sama dengan perilaku sebelumnya. Uji terpisah 1.000 pertandingan, 90 vs 40: menang 48,6%
vs 39,6%, operan yang sampai ke rekan 65% vs 50%.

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

Pada simulasi di atas terjadi sekitar 16 operan per menit. Sebanyak 71% dikuasai lagi oleh tim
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

## Press, cover, balance

200 pertandingan semua atribut acak sama, sebelum dan sesudah:

| Ukuran                                  | Sebelum | Sesudah |
| --------------------------------------- | ------- | ------- |
| Waktu bertahan dengan press atau tekel  | 23%     | 18%     |
| Tekel per tim per menit                 | 4,8     | 3,3     |
| Tekel per menit, Decision 90 / 40       | 3,2/6,0 | 2,1/4,0 |
| Dua pemain bertahan dalam 2 m dari bola | 21%     | 26%     |
| Gol per pertandingan                    | 7,4     | 6,6     |
| Operan per menit                        | 15,6    | 17,8    |

`pnpm sim:cepat` (150 pertandingan per baris, kebisingan sekitar 8 poin) tidak menunjukkan atribut
yang terbalik; Anticipation, Stamina, dan Dribbling tetap paling berpengaruh.

## Blok bertahan

200 pertandingan semua atribut acak sama, dibanding "Press, cover, balance":

| Ukuran                                | Sebelum | Sesudah |
| ------------------------------------- | ------- | ------- |
| Lebar rata-rata antar pemain bertahan | 1,3 m   | 2,05 m  |
| Dua pemain bertahan dalam 2 m bola    | 27%     | 18%     |
| Penekan dalam 1,2 m dari bola         | 28%     | 20%     |
| Waktu sprint saat bertahan            | 56%     | 36%     |
| Tenaga rata-rata saat bertahan        | 41%     | 52%     |
| Tekel per tim per menit               | 3,3     | 4,4     |
| Gol per pertandingan                  | 6,6     | 4,5     |
| Operan per menit                      | 17,8    | 15,6    |

Blok penuh (tanpa press, keduanya di sisi gawang) hanya 34% waktu bertahan; saat itu lebar rata-rata
3,1 m dan 57% waktunya selisih kedalaman di bawah 1 m. Tekel justru naik, terutama pada Decision
rendah (7,1 melawan 2,1 pada Decision 90 melawan 40). `pnpm sim:cepat` tidak menunjukkan atribut yang
terbalik; Vision seimbang (42% / 42%).

## Mencari ruang

150 pertandingan AI semua atribut acak sama, dibanding sesudah blok bertahan:

| Ukuran                                 | Sebelum | Sesudah |
| -------------------------------------- | ------- | ------- |
| Waktu rekan punya jalur operan terbuka | 38%     | 44%     |
| Rekan ditempel lawan dalam 1,5 m       | 42%     | 24%     |
| Jarak rata-rata rekan ke bola          | 2,8 m   | 3,9 m   |
| Rekan berada di belakang garis lawan   | 21%     | 7%      |
| Waktu rekan sprint                     | 58%     | 40%     |
| Operan sampai                          | 78%     | 84%     |
| Operan per menit                       | 15,4    | 19,0    |
| Gol per pertandingan                   | 4,6     | 3,5     |

Masalah terbuka:

- **Off the ball 90 melawan 40 tidak menguntungkan** (`sim:cepat` 41% / 44%, sebelumnya 48% / 34%).
  Percobaan hingga 600 pertandingan dengan berbagai bobot tidak membaliknya. Dugaan belum terbukti:
  tanpa through ball, ruang yang ditemukan belum bisa diubah menjadi peluang.
- Decision menjadi seimbang (39% / 38%, sebelumnya 51% / 33%).
- Lari ke belakang garis jarang berhasil sampai ada operan ke ruang kosong.

## Through ball

`pnpm sim:cepat` dan 450 pertandingan per baris (kebisingan sekitar 4 poin):

| Atribut (90 vs 40) | Sebelum | Sesudah          |
| ------------------ | ------- | ---------------- |
| passing            | 40/33   | 48/31            |
| vision             | 49/33   | 42/35            |
| offTheBall         | 41/44   | 35/42            |
| decision           | 39/38   | 35/45 (terbalik) |

- **Passing** kini terasa (operan ke ruang butuh ketepatan).
- **Vision** belum terasa; selisihnya masih di dalam kebisingan.
- **Decision terbalik.** Mematikan semua efek Decision pada AI justru menghasilkan 43/38, jadi
  Decision saat ini netral sampai merugikan. `laneGap` tinggi (hanya menembak saat jalur sangat
  longgar) paling merugikan. Perlu dirancang ulang.
- Simulasi cepat sempat 62 detik di satu run; biasanya 40 detik.

## Perbaikan Decision

Tiap komponen Decision dibalik arahnya satu per satu (300 pertandingan, Decision 90 melawan 40,
sebelumnya 34% / 46%):

| Komponen dibalik                 | 90 menang / kalah         |
| -------------------------------- | ------------------------- |
| jarak tembak                     | 41 / 34                   |
| jarak menerjang                  | 41 / 38                   |
| celah tembak                     | 35 / 43 (kecil)           |
| waktu tekel                      | 30 / 51 (arah awal benar) |
| hemat tenaga, lama rencana       | tidak berpengaruh         |
| jarak tembak + menerjang + celah | **55 / 27**               |

Arah lama ("hati-hati": menembak dekat, celah lebar, menunggu pemicu) membuat pemain Decision tinggi
pasif. Sekarang Decision tinggi membaca peluang: menembak dari lebih jauh lewat celah lebih sempit
dan menutup bola dari lebih jauh; rendah ragu-ragu. Waktu tekel dan hemat tenaga tidak diubah.

Hasil `pnpm sim:cepat` sesudahnya: Decision 58 / 28. Vision (44 / 37) dan Off the ball (38 / 41) pada
500 pertandingan masih belum terasa; dugaan belum terbukti: lawan AI belum bereaksi terhadap lari
ke belakang garis dan operan ke ruang.

## Ujian aksi

`pnpm sim:aksi` memberi satu pemain atribut 90 atau 40, hal lain sama, lalu membandingkan hasil
aksinya (100 pertandingan per level, 250 untuk Vision, sekitar 70 detik). Kolom z di bawah 2
berarti selisihnya belum bisa dibedakan dari kebisingan. Hasil terakhir:

| Atribut      | Ukuran                                  | 40   | 90   | z    | Vonis        |
| ------------ | --------------------------------------- | ---- | ---- | ---- | ------------ |
| passing      | operan sampai                           | 0,70 | 0,76 | 2,1  | benar        |
| passing      | galat arah (derajat)                    | 8,5  | 1,3  | 32   | benar        |
| shooting     | tembakan on target                      | 0,70 | 0,98 | 9,1  | benar        |
| tackling     | tekanan berujung rebut                  | 0,05 | 0,31 | 9,2  | benar        |
| strength     | bola dipertahankan dari tekanan         | 0,75 | 0,94 | 6,6  | benar        |
| dribbling    | bola dipertahankan dari tekanan         | 0,76 | 0,93 | 5,7  | benar        |
| firstTouch   | kontrol pertama bersih                  | 0,81 | 0,98 | 16,0 | benar        |
| composure    | galat tembakan saat ditekan             | 5,7  | 2,8  | 10,1 | benar        |
| vision       | pelari terlihat saat membawa bola       | 0,06 | 0,08 | 3,5  | benar, kecil |
| vision       | through ball dicoba                     | 0,06 | 0,09 | 2,6  | benar, kecil |
| anticipation | jeda bereaksi pada operan lawan (detik) | 0,32 | 0,20 | 6,6  | benar        |
| positioning  | jarak penutup terakhir ke garis gawang  | 2,68 | 2,02 | 10,2 | benar        |
| decision     | tekel menang                            | 0,89 | 0,93 | 2,2  | benar        |
| offTheBall   | operan ke dia sampai                    | 0,74 | 0,76 | 0,8  | tidak terasa |
| composure    | operan sampai saat ditekan              | 0,73 | 0,75 | 0,7  | tidak terasa |

### Yang diubah agar terukur

- **Flair** (atribut ke-17): tipuan (F/H). AI di bawah Flair 70 tidak menipu, jadi 40 melawan 90 terukur dari bola yang dipertahankan. Tipuan di Flair 65 untuk semua AI membuat gol naik 2,6 kali dan dibatalkan.
- **Vision**: pelari harus ada dalam sudut pandang pengoper agar bisa dioper ke ruang (through
  ball). Sudut pandang menyempit saat ditekan menurut Composure. Operan biasa ke kaki tidak dibatasi:
  percobaan membatasinya juga membuat Vision tinggi kalah di sim:cepat karena lebih banyak
  operan berisiko, jadi dibatalkan.
- **Anticipation**: terukur dari jeda mengubah keputusan gerak setelah lawan mengoper (input
  AI), bukan dari pencegatan. Percobaan "memotong di jalur operan" tidak menambah pencegatan
  dan dibuang.
- **Positioning**: terukur dari jarak penutup terakhir ke garis bola-gawang. Pemain yang
  menjaga lawan tanpa bola juga menggeser badannya ke jalur operan sesuai Positioning.
- **Decision**: terukur lewat menang tekel (jangkauan terjang). Percobaan melepas bola lebih
  awal membuat Decision tinggi kalah gol di sim:cepat (operan terlalu sering), jadi dibatalkan.

### Masih terbuka

- **Off the ball** dan **Composure pada operan** belum terbaca; efeknya kecil dan jumlah
  sampel operan sedikit.
- Penyebab hilang bola, dari 40 pertandingan (60 detik, semua atribut 65), per pertandingan:
  22 operan (16 sampai, 4,5 dipotong, 1 kembali ke pengoper), 6,6 tembakan, dan **30 tekel
  menang** (88 persen tekel berhasil). Dari 28,5 kali bola berpindah tangan, sekitar 84 persen
  karena tekel, hanya sekitar 16 persen karena operan dipotong. Jadi pemilihan operan AI bukan
  penyebab utamanya (dugaan awal salah). Yang menentukan adalah laju tekel: bola berpindah
  tangan rata-rata tiap 2 detik. Itu keputusan rasa permainan, belum diubah.
- Through ball dengan Vision tinggi tidak lebih sering sampai ke penerima AI (jumlah
  percobaan Vision rendah dan tinggi tidak sebanding, jadi belum dijadikan ukuran).

## Roadmap

| Tahap         | Isi                                                                         | Status              |
| ------------- | --------------------------------------------------------------------------- | ------------------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai             |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai             |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi)  |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan (lihat `docs/2v2.md`)                | Tahap 1 - 5 selesai |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana             |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana             |

## Putaran 4 Desember 2026

- **Tekel lebih jarang**: jeda terjang AI 1,1 menjadi 2,4 detik, ditambah jeda 1,8 detik setelah
  baru kehilangan bola (regroup). Tekel menang turun dari sekitar 29 ke 11 per menit.
- **Stamina**: AI sprint hanya jika mendesak saat tenaga di bawah 55 persen, berhenti sprint saat
  lelah sampai pulih 25 persen (hysteresis), dan tidak menerjang di bawah tenaga 20 persen. Tenaga
  rata-rata naik dari 0,43 ke 0,56; waktu di bawah 30 persen turun dari 40 ke 5 persen. Lelah kini
  menambah galat operan, tembakan, dan jeda gagal tekel.
- **Kendali pindah saat operan dilepas**, **operan kapan saja** (garis merah untuk jalur berisiko),
  dan **penerima terobosan berlari menyongsong** titik jalur bola.
- Vision sulit terbaca di 2v2: hanya ada satu rekan, jadi sudut pandang jarang menentukan.
  Perlu tim lebih besar untuk mengujinya.
