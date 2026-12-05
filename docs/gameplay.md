# Cara bermain

Biru menyerang ke kanan, merah ke kiri. Klik lapangan dulu agar keyboard aktif.
Pertandingan tidak punya batas waktu. Tim yang memulai dengan bola dipilih di panel;
setelah gol, tim yang kebobolan yang memulai dengan bola. Setiap tim punya dua pemain (bernomor 1
dan 2). Manusia mengendalikan satu pemain per tim; rekannya digerakkan AI.

## Ganti pemain

- Kendali pindah otomatis saat pemain lain di tim Anda menguasai bola. Saat operan dilepas,
  kendali **langsung** pindah ke penerima (cincin berpindah tanpa menunggu bola sampai). Selama
  bola meluncur, penerima digerakkan AI menyongsong bola, dan baru bisa Anda gerakkan setelah
  bola menempel padanya, supaya tidak kabur dari bola.
- **Q** (orang kedua: **H**) pindah ke rekan **hanya saat bertahan atau bola lepas**. Saat tim
  Anda menyerang (menguasai bola atau operannya meluncur), Q diabaikan dan kendali diatur
  otomatis. Pilihan ini bertahan sampai pembawa bola berganti.
- Pindah manual diabaikan saat sedang mengisi tembakan.
- Tombol operan, tembak, dan tekel yang masih ditahan saat berpindah harus dilepas lalu ditekan
  lagi. Arah, sprint, dan bayangi langsung berlaku.

## Tombol

| Aksi                     | Pemain 1         | Pemain 2  | Berlaku saat                                                       |
| ------------------------ | ---------------- | --------- | ------------------------------------------------------------------ |
| Gerak                    | Panah            | I J K L   | selalu                                                             |
| Sprint                   | E                | U         | selalu, selama tenaga belum habis                                  |
| Tembak (tahan, lepas)    | D                | O         | menyerang                                                          |
| Bidik tiang atas / bawah | D + atas / bawah | O + I / K | menyerang                                                          |
| Lindungi bola            | Tab              | [         | menyerang                                                          |
| Tekel                    | A                | P         | bertahan atau bola lepas                                           |
| Operan                   | S                | ;         | menyerang                                                          |
| Bidik operan             | S + arah         | ; + arah  | menyerang                                                          |
| Through ball             | W                | Y         | menyerang (operan ke ruang di depan rekan yang berlari)            |
| Tipuan (Flair)           | F                | H         | menyerang (mengelak dari lawan yang menekan)                       |
| Bayangi                  | S                | ;         | bertahan atau bola lepas                                           |
| Press                    | S + E            | ; + U     | bertahan atau bola lepas (merebut hanya dari lawan yang menguasai) |
| Ganti pemain             | Q                | H         | bertahan atau bola lepas                                           |
| Pause                    | Esc              | Esc       | selalu                                                             |

Lainnya: **M** ganti mode (lawan AI, tonton AI, dua manusia), **R** ulang, **V** lihat area
awareness.

## Kondisi pemain

Tiap pemain berada di salah satu kondisi: **menyerang**, **bertahan**, atau **bola lepas**.
Penguasaan bertahan sebentar walau bola sedikit di luar jangkauan (maksimal 0,5 detik atau 2,8 m).
Tombol yang tidak berlaku diredupkan di layar.

## Mekanik

- **Dribble**: bola dijaga di depan arah hadap dan diputar mengitari badan saat berbelok.
  Sprint membuat bola lebih jauh. Membawa bola sedikit lebih lambat.
- **Sentuhan pertama**: bola yang datang terlalu kencang bisa memantul lepas.
- **Tembakan**: otomatis mengarah ke gawang. Arah tombol dibaca saat tombol tembak dilepas.
  Makin membelakangi gawang, makin lama berbalik dan makin lemah tembakannya.
- **Operan**: melepas bola ke rekan terbaik. Arah tombol membiaskan pilihan. Vision menentukan
  jangkauan dan ketepatan menilai jalur; Passing menentukan akurasi dan kecepatan bola. Tombol yang sudah
  ditahan sebelum menguasai bola tidak dihitung; tekan ulang untuk mengoper.
- **Menerima dan memotong operan**: bola operan yang meluncur hanya bisa diambil pemain, kawan
  maupun lawan, yang berada sangat dekat dengan lintasannya (0,7 m). Operan yang melenceng harus
  dijemput. Operan berakhir saat dikuasai, membentur badan, atau melambat.
- **Bola keluar**: bola kembali ke tengah untuk tim yang tidak terakhir menyentuh, termasuk lewat
  pantulan badan. Selama menunggu, lawan ditahan 1,5 m dari bola.
- **Rekan satu tim** tidak merebut bola dari pembawa yang masih menjangkaunya.
- **Gerak tanpa bola AI**: rekan pembawa bola memilih titik ruang (jalur operan, keunggulan atas
  lawan, di luar pandangan atau di belakang garis, tidak menutupi jalur dribel), lalu bergerak sesuai
  situasi: **datang** mendekat saat pembawa ditekan, **menunggu** tanpa sprint saat pembawa punya
  waktu, **lari** ke belakang garis saat pembawa bebas dan menghadap depan, atau **menipu** dengan
  menjauh dulu saat dijaga dekat. Rencana dipegang sebentar (diatur Decision). Off the ball
  menentukan seberapa besar lawan diperhitungkan. Rekan juga sadar kalau pembawa bola (atau posisinya sebentar lagi) terlalu dekat: ia
  mengganti tujuan ke ruang lain. Kesadaran ini tidak bergantung pada Off the ball.
- **Operan kapan saja**: operan (S atau W) selalu bisa dilakukan, tidak menunggu jalur terbuka.
  Garis putus-putus putih berarti jalurnya layak, **merah** berarti berisiko dipotong lawan.
  Sampai atau dicegat ditentukan fisika, bukan syarat tombol. AI tetap hanya mengoper lewat
  jalur yang layak.
- **Tipuan (F / H)**: pembawa bola bergeser ke samping, dan sesaat bola tak bisa direbut (tekel
  dan press lawan lewat begitu saja). Flair tinggi: lebih lama, lebih jauh, dan jarang gagal. Tipuan
  yang gagal membuat bola terlepas dari kaki. Jeda 2,5 detik. AI baru berani menipu jika
  Flair 70 ke atas; Decision 55 ke atas membaca tipuan dan menunggu, tidak menerjang.
- **Through ball** (tombol W / Y): jika rekan berlari ke gawang lawan, bola dibidik ke ruang di
  depannya, bukan ke kakinya. Penerima langsung dikendalikan Anda dan AI penerima berlari menyongsong titik jalur bola. Lingkaran kecil menandai titik sasarannya. Operan biasa (S) tetap ke kaki. AI memilih sendiri. Vision tinggi membidik cukup jauh dan mengenali jalur yang menembus di antara
  dua lawan; Vision rendah tetap membidik dekat kaki sehingga bola tertinggal. Passing menentukan
  seberapa akurat bolanya sampai.
- **Blok AI**: tanpa pemicu, kedua pemain bertahan segaris di sisi gawang dari bola (2,6 m, jarak
  antar pemain 3,4 m), bergeser mengikuti sisi bola dan berjalan tanpa sprint. Sprint hanya untuk
  kembali setelah terlewati. Pemain di sisi lawan tanpa bola bergeser ke jalur operannya, dan turun
  jika lawan itu sudah di belakang garis.
- **Press AI**: hanya satu pemain, saat ada pemicu: sentuhan lepas, pembawa membelakangi gawang yang
  diserangnya, atau pembawa berhenti, dengan tenaga cukup. Bola dekat gawang sendiri selalu ditekan.
  Decision tinggi juga menutup bola dari lebih jauh tanpa pemicu; rendah ragu-ragu. Bola lolos dari jangkauan: kembali ke
  blok.
- **Cover AI**: saat rekan menekan, pemain kedua diagonal di belakangnya. Positioning tinggi tepat di
  posisi; rendah cenderung menempel lawan yang berada di sisi gawang dari bola.
- **Pelapis AI**: jika rekan sudah terlewati, pemain tersisa mundur ke antara bola dan gawang
  sendiri. Positioning tinggi mundur penuh; rendah tetap dekat lawan yang dijaga.
- **Lindungi bola**: lambat, tetapi badan lebih berat dan membelakangi lawan yang disadari.
- **Tekel**: badan diputar ke bola dulu jika perlu, lalu menerjang. Gagal berarti ada jeda.
  Tidak berhasil jika badan lawan mana pun menghalangi bola.
- **Bayangi**: otomatis menjaga jarak di antara bola dan gawang sendiri, badan menghadap bola.
- **Press**: otomatis menempel ke bola. Bola direbut setelah jalur ke bola terbuka cukup lama,
  tanpa jeda hukuman.
- **Awareness**: pemain hanya menyadari lawan di dalam jangkauan dan sudut pandangnya
  (kontak badan selalu terasa). Keduanya menyempit saat ditekan.
- **Out**: bola yang melewati garis samping, atau garis gawang di luar mulut gawang,
  dikembalikan ke tengah lapangan dan dimulai oleh tim yang tidak terakhir menyentuhnya.
- **Kickoff**: tim yang kebobolan memulai dengan bola. Tim pertama juga bisa dipilih
  sebelum pertandingan dimulai.

## Indikator di layar

| Indikator                        | Arti                                                |
| -------------------------------- | --------------------------------------------------- |
| Batang hijau di bawah pemain     | Tenaga                                              |
| Batang oranye                    | Tenaga di bawah 30%, lari mulai melambat            |
| Batang merah                     | Tenaga habis, belum bisa sprint sampai pulih ke 25% |
| Busur kuning mengelilingi pemain | Kemajuan press, penuh berarti bola direbut          |
| Cincin putih                     | Pemain yang digerakkan tombol utama                 |
| Cincin kuning                    | Pemain yang digerakkan orang kedua                  |
| Garis putus-putus                | Sasaran operan: putih = layak, merah = berisiko     |
