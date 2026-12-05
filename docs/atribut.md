# Atribut dan stamina

Nilai 1 sampai 99, bawaan 65. Pemetaan ke fisika ada di
`packages/engine/src/config/stats.ts`, angka dasar di `config/tuning.ts`.
Duel tidak memakai dadu tersembunyi. Satu-satunya acak adalah sebaran tembakan dan galat operan,
memakai seed yang bisa diulang.

| Kelompok | Atribut      | Pengaruh jika tinggi                                                                                                               |
| -------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Teknik   | Dribbling    | Bola lebih rapat, lebih cepat saat membawa bola, lebih tahan press                                                                 |
| Teknik   | First touch  | Bola kencang lebih mudah diterima, gagal kontrol lebih singkat                                                                     |
| Teknik   | Passing      | Operan lebih akurat dan lebih cepat                                                                                                |
| Teknik   | Shooting     | Tembakan lebih akurat                                                                                                              |
| Teknik   | Tackling     | Jangkauan kaki lebih lebar, jeda gagal lebih singkat, press lebih cepat merebut                                                    |
| Fisik    | Speed        | Top speed sprint dan lari lebih tinggi                                                                                             |
| Fisik    | Acceleration | Lebih cepat mencapai kecepatan penuh                                                                                               |
| Fisik    | Agility      | Berbelok, berbalik, dan bergerak membayangi lebih cepat                                                                            |
| Fisik    | Strength     | Lebih berat saat adu badan                                                                                                         |
| Fisik    | Stamina      | Sprint lebih lama, pemulihan lebih cepat                                                                                           |
| Mental   | Anticipation | Membaca bola lebih cepat, jangkauan awareness lebih luas, AI bereaksi lebih cepat saat lawan mengoper                              |
| Mental   | Positioning  | Hanya AI: penjaga menutup jalur operan dan melapisi rekan yang terlewati                                                           |
| Mental   | Off the ball | Hanya AI: rekan tanpa bola mencari ruang; rendah tidak memperhitungkan lawan                                                       |
| Mental   | Vision       | Sudut pandang dan jangkauan operan lebih luas (pelari harus terlihat untuk through ball), gerak lawan diperhitungkan saat mengoper |
| Mental   | Composure    | Awareness dan akurasi tidak banyak turun saat ditekan                                                                              |
| Mental   | Decision     | Hanya AI: berani menembak dari jauh dan lewat celah sempit, menutup bola dari jauh, waktu tekel, membaca tipuan, hemat tenaga      |
| Mental   | Flair        | Tipuan (F): lebih lama, lebih jauh, jarang gagal. AI baru berani menipu di Flair 70 ke atas                                        |

Untuk pemain manusia, **Decision, Positioning, dan Off the ball tidak berpengaruh**: keputusan dan posisi ada di
tangan pemain. Semuanya tetap berlaku pada lawan dan rekan yang digerakkan AI.

## Stamina

Tenaga tiap pemain 0 sampai 100%.

| Kejadian                          | Efek                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| Sprint atau press sambil bergerak | Berkurang; dari penuh habis dalam 3,5 s (Stamina 1) sampai 10 s (Stamina 99)        |
| Tekel                             | Berkurang 7%                                                                        |
| Diam                              | Pulih 11% per detik, dikali faktor Stamina (0,7 sampai 1,2)                         |
| Lari, membayangi, lindungi bola   | Pulih 3,5% per detik, dikali faktor yang sama                                       |
| Di bawah 30%                      | Kecepatan turun bertahap sampai 85%                                                 |
| Habis                             | Tidak bisa sprint; press menjadi bayangi; berlaku sampai tenaga 25%                 |
| Lelah (di bawah 30%)              | Galat operan dan tembakan naik sampai 60%; jeda setelah tekel gagal naik sampai 60% |
| Tipuan                            | Berkurang 4%                                                                        |
| Setelah gol                       | Tenaga terbawa ke kickoff, ditambah 25%                                             |

Mengulang pertandingan (R) mengisi penuh tenaga.
