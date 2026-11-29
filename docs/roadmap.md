# Keseimbangan dan roadmap

## Hasil simulasi saat ini

`pnpm sim`: AI lawan AI 2v2, 300 pertandingan 1 menit per baris. Atribut dasar acak (45 sampai 85)
dan sama untuk kedua tim, lalu satu atribut dibuat 90 melawan 40 pada kedua pemain tim itu.
Baris `sama` adalah pembanding tanpa selisih, dan menunjukkan kebisingan hasil sekitar beberapa persen.

| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol       |
| ------------------ | ------ | ----- | ---- | --------- |
| sama               | 38%    | 47%   | 15%  | 1029-1110 |
| dribbling          | 56%    | 31%   | 14%  | 1211-941  |
| firstTouch         | 51%    | 34%   | 15%  | 1227-913  |
| shooting           | 78%    | 12%   | 10%  | 1446-570  |
| tackling           | 48%    | 35%   | 17%  | 1166-987  |
| speed              | 61%    | 28%   | 11%  | 1419-800  |
| acceleration       | 50%    | 37%   | 13%  | 1136-1000 |
| agility            | 59%    | 30%   | 11%  | 1272-887  |
| strength           | 50%    | 34%   | 16%  | 1156-957  |
| stamina            | 55%    | 29%   | 15%  | 1268-880  |
| anticipation       | 58%    | 30%   | 11%  | 1286-894  |
| vision             | 39%    | 44%   | 17%  | 1045-1118 |
| composure          | 55%    | 33%   | 12%  | 1187-950  |
| decision           | 60%    | 27%   | 13%  | 1241-951  |

Cara membacanya:

- Selisih beberapa persen masih bisa berupa kebisingan. Pembanding `sama` pun tidak seimbang
  (38% lawan 47%) walau kedua tim identik.
- Paling berpengaruh: **Shooting (78%)**, terlalu dominan dan perlu dihaluskan.
- Jelas di atas pembanding: Speed, Decision, Agility, Anticipation, Dribbling, Stamina,
  Composure, First touch.
- Lebih kecil: Acceleration, Strength, Tackling.
- **Vision belum terasa** (39% lawan 38%).
- Simulasi ini mengukur AI, bukan pemain manusia.
- AI sangat deterministik, sehingga atribut dasar dan posisi awal diacak.

## Operan AI

Diukur pada 200 pertandingan 1 menit dengan atribut 65: sekitar 1 operan per menit, 63% sampai ke
rekan dan 27% direbut lawan. AI jarang mengoper karena jalur dianggap tidak aman saat lawan
menempel. Jika ambang `passOptionGap` pada atribut 65 diturunkan sampai sekitar 0,70 m, operan
naik ke sekitar 16 per menit tetapi hanya sekitar sepertiganya sampai. Perbaikan berikutnya ada
pada posisi rekan tanpa bola dan cara AI melepaskan diri dari tekanan, bukan pada angka ambang saja.

## Roadmap

| Tahap         | Isi                                                                         | Status                      |
| ------------- | --------------------------------------------------------------------------- | --------------------------- |
| Prototipe 1v1 | Gerak, dribble, tembak, tekel, press, awareness, atribut, AI                | Selesai                     |
| A. Poles 1v1  | Stamina, top speed, indikator                                               | Selesai                     |
| A. lanjutan   | Rasa main dari uji coba, perbaikan atribut pada AI                          | Selesai (simulasi)          |
| B. 2v2        | Operan, Vision, ganti pemain, AI rekan (lihat `docs/2v2.md`)                | Sebagian (AI rekan selesai) |
| C. Pelatih    | Atribut taktik dan mental pelatih, kecocokan dengan pemain, pilih tim lawan | Rencana                     |
| D. Backend    | Hono, Prisma, PostgreSQL, Zod, Hono RPC client                              | Rencana                     |
