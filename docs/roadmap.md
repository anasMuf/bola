# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI, 300 pertandingan 1 menit per baris. Atribut dasar acak (45 sampai 85)
dan sama untuk kedua pemain, lalu satu atribut dibuat 90 melawan 40. Baris `sama` adalah
pembanding tanpa selisih, dan menunjukkan kebisingan hasil sekitar beberapa persen.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       |
| ------------------ | ------ | ----- | ---- | --------- |
| sama               | 43%    | 45%   | 12%  | 1283-1297 |
| dribbling          | 64%    | 30%   | 6%   | 1553-1004 |
| firstTouch         | 62%    | 31%   | 8%   | 1532-965  |
| shooting           | 65%    | 24%   | 11%  | 1464-930  |
| tackling           | 50%    | 40%   | 10%  | 1397-1162 |
| speed              | 63%    | 29%   | 8%   | 1571-965  |
| acceleration       | 60%    | 33%   | 7%   | 1540-1043 |
| agility            | 51%    | 40%   | 9%   | 1409-1175 |
| strength           | 57%    | 36%   | 7%   | 1492-1033 |
| stamina            | 55%    | 33%   | 12%  | 1435-1121 |
| anticipation       | 48%    | 43%   | 9%   | 1387-1147 |
| composure          | 50%    | 37%   | 13%  | 1340-1198 |
| decision           | 62%    | 29%   | 9%   | 1494-1078 |

Cara membacanya:

- Semua atribut kini memberi keunggulan; tidak ada lagi yang terbalik atau netral.
- Paling berpengaruh: Dribbling, Shooting, Speed, First touch, Decision, Acceleration, Strength.
- Berpengaruh sedang: Stamina, Agility, Composure, Tackling, Anticipation.
- **Anticipation tidak lagi terbalik.** Sebelumnya nilai tinggi justru kalah (31% menang, 66% kalah)
  karena AI yang bereaksi cepat terlalu sering menerjang bola yang sedang menjauh. Sekarang AI
  hanya menekel bola yang bisa dijangkau, jadi reaksi cepat menguntungkan.
- **Shooting kini berpengaruh.** Sebelumnya nyaris netral karena AI menembak dari sekitar 4 m dan
  gawang tanpa kiper selalu bisa dimasuki. Sebaran tembakan dibuat melengkung: nilai rendah liar,
  sedangkan 65 ke atas tetap akurat dari dekat.
- **Composure kini berpengaruh.** AI memang sering menembak dalam tekanan (rata-rata tekanan 0,59),
  tetapi tambahan melenceng akibat tekanan terlalu kecil dibandingkan sebaran dasar. Rentangnya
  diperbesar sehingga composure rendah jelas merugikan saat ditekan.
- **Strength kini berpengaruh.** Adu badan sebelumnya hanya terjadi saat badan bertumpuk dan jarang
  menentukan perebutan bola. Sekarang kekuatan juga menentukan lama press: penekan yang lebih berat
  lebih cepat merebut, pembawa yang lebih berat bertahan lebih lama (pada nilai 65 tetap netral).
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik. Dengan atribut dasar yang seragam, perubahan sangat kecil pada
  kecepatan bisa membalik hasil duel tertentu. Karena itu atribut dasar dan posisi awal diacak.

## Roadmap

| Tahap         | Isi                                                                         | Status             |
| ------------- | --------------------------------------------------------------------------- | ------------------ |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai            |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai            |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi) |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan                                      | Rencana            |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana            |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana            |
