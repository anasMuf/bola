# Fisika tendangan (operan dan tembakan)

Operan dan tembakan memakai satu model di `systems/kick.ts`. Semua angka ada di `TUNING.kick`,
`TUNING.pass`, `TUNING.shot`, dan pemetaan atribut di `config/stats.ts`.

## Tenaga

| Sumber              | Pengaruh                                                                           |
| ------------------- | ---------------------------------------------------------------------------------- |
| Muatan (tembakan)   | Kecepatan awal naik dari `shot.minSpeed` ke `shot.maxSpeed`                        |
| Strength + Shooting | `shotPower` 0,82 sampai 1,12 (60% Strength, 40% Shooting)                          |
| Strength + Passing  | `passPower` 0,75 sampai 1,15: batas kecepatan awal operan (`pass.maxSpeed`)        |
| Sudut badan         | Membelakangi arah tendangan: tembakan 30%, operan 25% lebih lemah (linear 0..180°) |
| Lelah               | Tenaga turun sampai `kick.tiredPower` (0,85) saat energi habis                     |
| Gerak pemain        | `kick.carry` (35%) kecepatan pemain searah tendangan ditambahkan ke bola           |

## Bobot operan

Kecepatan awal operan dihitung dari fisika, bukan ditebak dari jarak. Dari jarak dipilih
kecepatan rata-rata yang diinginkan (pendek pelan, panjang kencang), lalu kecepatan awal agar
bola yang melambat karena gesekan tiba pada waktunya: `v0 = pace + friction * jarak / (2 * pace)`.
Operan sangat jauh bisa melebihi tenaga pengoper: bolanya kurang kencang dan sampai lemah.
Bobot punya galat (terlalu pelan atau keras) yang mengecil dengan Passing, dan membesar saat
ditekan (dikurangi Composure) atau lelah.

## Galat arah

Simpangan sudut dari beberapa sumber yang saling lepas, digabung secara kuadrat:

- teknik dasar (Shooting atau Passing)
- tekanan lawan, diperkecil Composure
- sudut badan: menendang ke arah yang tidak dihadap (tembakan memakai sudut saat menendang,
  jadi berbalik dulu mengurangi akibatnya)
- berlari: sprint penuh menambah galat, diperkecil Agility
- tenaga besar (tembakan): muatan penuh lebih liar daripada tembakan pelan

Lalu dikalikan faktor lelah (`stamina.tiredError`).

## AI

AI menahan tombol tembak secukupnya agar bola tiba sekitar `ai.shootFlight` detik, dengan
memperhitungkan tenaga kakinya, sehingga tidak menembak lebih keras dari perlu.

## Ujian aksi

`pnpm sim:aksi` mengukur: tembakan galat dan tenaga tembakan (Shooting, Strength), bobot operan
galat (Passing, Composure), dan galat tembakan saat ditekan (Composure).
