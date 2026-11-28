# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI, 300 pertandingan 1 menit per baris. Atribut dasar acak (45 sampai 85)
dan sama untuk kedua pemain, lalu satu atribut dibuat 90 melawan 40. Baris `sama` adalah
pembanding tanpa selisih, dan menunjukkan kebisingan hasil sekitar beberapa persen.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       |
| ------------------ | ------ | ----- | ---- | --------- |
| sama               | 48%    | 41%   | 12%  | 1409-1347 |
| dribbling          | 61%    | 30%   | 9%   | 1684-1061 |
| firstTouch         | 59%    | 36%   | 5%   | 1586-1198 |
| shooting           | 51%    | 39%   | 10%  | 1438-1326 |
| tackling           | 50%    | 43%   | 8%   | 1451-1290 |
| speed              | 60%    | 37%   | 4%   | 1741-1074 |
| acceleration       | 62%    | 33%   | 5%   | 1812-1046 |
| agility            | 56%    | 33%   | 11%  | 1531-1213 |
| strength           | 55%    | 37%   | 8%   | 1554-1138 |
| stamina            | 54%    | 36%   | 10%  | 1479-1264 |
| anticipation       | 31%    | 66%   | 4%   | 1019-1810 |
| composure          | 47%    | 41%   | 12%  | 1391-1361 |
| decision           | 55%    | 37%   | 8%   | 1520-1233 |

Cara membacanya:

- Speed, Acceleration, Dribbling, dan First touch memberi keunggulan paling jelas.
- Shooting, Tackling, dan Composure nyaris tidak berpengaruh pada AI lawan AI.
- **Anticipation terbalik**: nilai tinggi justru lebih sering kalah. Perlu diselidiki.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik. Dengan atribut dasar yang seragam, perubahan sangat kecil pada
  kecepatan bisa membalik hasil duel tertentu. Karena itu atribut dasar dan posisi awal diacak.

## Roadmap

| Tahap         | Isi                                                                         | Status     |
| ------------- | --------------------------------------------------------------------------- | ---------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai    |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai    |
| A. lanjutan   | Rasa main dari uji coba, perbaikan Anticipation dan Shooting pada AI        | Berikutnya |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan                                      | Rencana    |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana    |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana    |
