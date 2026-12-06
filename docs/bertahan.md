# Bertahan sebagai unit

Bertahan AI mengikuti prinsip zonal: **peran ditentukan per momen dari posisi bola**, bukan tugas
tetap tiap pemain, dan posisi dibaca dari bola, gawang sendiri, dan rekan, bukan dari lawan.

Sumber: [FA, roles and responsibilities](https://learn.englandfootball.com/articles/resources/2022/how-to-defend-like-england-roles-and-responsibilities),
[FIFA Training Centre, zonal defending](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/zonal-defending/from-principles-to-practice-using-a-progressive-methodology.php),
[Principles of Pressing, Cover and Balance](https://www.sportsessionplanner.com/s/eWuyi/Technical---Principles-of-Pressing-Cover-and-Balance.html).

## Peran per momen

| Peran    | Siapa                                         | Tugas                                                                              |
| -------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| Tekan    | Paling dekat ke bola (sisi gawang diutamakan) | Menahan jarak `standoff` di jalur bola ke gawang; menyerbu hanya saat ada pemicu   |
| Lapis    | Kedua terdekat                                | Di belakang penekan dan bergeser ke tengah gawang: menjaga **ruang**, bukan pemain |
| Seimbang | Sisanya                                       | Lebih dalam dan menutup sisi jauh agar bola tidak mudah dipindah, tetap rapat      |

Peran bertukar otomatis saat bola berpindah. Semua angka ada di `TUNING.ai.shape` dan
`TUNING.ai.press`.

## Pemicu press

Penekan menyerbu hanya jika: sentuhan pembawa lepas, pembawa berhenti, pembawa membelakangi
gawang yang diserangnya, atau bola dekat gawang sendiri. Di luar itu ia menjaga jarak dan tidak
sprint. Terlalu lelah: tidak menyerbu kecuali bahaya.

## Atribut

- Decision: jarak menutup bola tanpa pemicu (rendah ragu, tinggi membaca peluang).
- Anticipation: kecepatan membaca gerak bola.
- Positioning: tepatnya ruang yang dijaga; rendah cenderung menempel penyerang terdekat.
- Stamina: berapa lama bisa menyerbu; lelah berhenti menyerbu.
- Tackling: hasil saat menerjang.
