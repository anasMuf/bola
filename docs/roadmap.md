# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 300 pertandingan 1 menit per baris. Atribut dasar acak (45 sampai 85)
dan sama untuk kedua tim, lalu satu atribut dibuat 90 melawan 40 pada kedua pemain tim itu.
Baris `sama` adalah pembanding tanpa selisih, dan menunjukkan kebisingan hasil sekitar beberapa persen.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       |
| ------------------ | ------ | ----- | ---- | --------- |
| sama               | 47%    | 42%   | 11%  | 1184-1122 |
| dribbling          | 58%    | 32%   | 10%  | 1313-917  |
| firstTouch         | 62%    | 29%   | 9%   | 1394-918  |
| shooting           | 73%    | 19%   | 8%   | 1518-628  |
| tackling           | 52%    | 36%   | 11%  | 1262-1108 |
| speed              | 52%    | 37%   | 11%  | 1368-1008 |
| acceleration       | 54%    | 32%   | 14%  | 1267-1008 |
| agility            | 56%    | 33%   | 11%  | 1304-954  |
| strength           | 54%    | 35%   | 11%  | 1442-941  |
| stamina            | 59%    | 28%   | 13%  | 1372-938  |
| anticipation       | 61%    | 29%   | 10%  | 1368-934  |
| vision             | 51%    | 38%   | 11%  | 1174-1060 |
| composure          | 54%    | 33%   | 12%  | 1281-965  |
| decision           | 53%    | 37%   | 10%  | 1281-991  |

Cara membacanya:

- Semua atribut memberi keunggulan di atas baseline (47% menang).
- Paling berpengaruh: Shooting (73%), First touch (62%), Anticipation (61%), Stamina (59%),
  Dribbling (58%), Agility (56%).
- Berpengaruh sedang: Acceleration (54%), Strength (54%), Composure (54%), Decision (53%),
  Tackling (52%), Speed (52%), Vision (51%).
- **Shooting masih paling dominan**, tetapi turun dari 80% ke 73% setelah AI rekan mulai
  menutup jalur dan menjaga pemain kedua. Masih perlu dihaluskan.
- **Vision paling lemah (+4)**: AI baru memakai operan pada situasi tertentu. Pengaruhnya bisa
  dinaikkan pada pass keseimbangan berikutnya.
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik. Dengan atribut dasar yang seragam, perubahan sangat kecil pada
  kecepatan bisa membalik hasil duel tertentu. Karena itu atribut dasar dan posisi awal diacak.

## Roadmap

| Tahap         | Isi                                                                         | Status                      |
| ------------- | --------------------------------------------------------------------------- | --------------------------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai                     |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai                     |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi)          |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan (lihat `docs/2v2.md`)                | Sebagian (AI rekan selesai) |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana                     |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana                     |
