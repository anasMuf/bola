/** Semua angka "rasa main" ada di sini. Satuan: meter, detik. */
export const TUNING = {
  // setengah lapangan asli (52,5 x 68 m) dan gawang asli (7,32 m); biru menyerang gawang besar di
  // x = length. Merah, saat merebut bola, menyerang dua gawang kecil di garis tengah (x = 0).
  pitch: {
    length: 52.5,
    width: 68,
    goalWidth: 7.32,
    postRadius: 0.06, // tiang gawang memantulkan bola
    miniGoalWidth: 3,
    miniGoalSpots: [0.27, 0.73], // posisi tengah gawang kecil, bagian dari lebar lapangan
  },
  player: {
    radius: 0.3,
    runSpeed: 5,
    sprintSpeed: 7.6,
    shieldSpeed: 2.3,
  },
  ball: {
    radius: 0.11,
    friction: 2, // perlambatan m/s^2
    restitution: 0.7, // sisa kecepatan setelah memantul
  },
  dribble: {
    // reach: jangkauan kontrol, distance: posisi ideal bola di depan pemain
    // grip: seberapa kuat bola ditarik ke posisi itu, swing: radian bola diputar mengitari badan
    run: { reach: 1.25, distance: 0.72, grip: 9, swing: 0.9 },
    sprint: { reach: 1.5, distance: 1.0, grip: 7, swing: 0.8 },
    shield: { reach: 0.95, distance: 0.62, grip: 10, swing: 0.9 },
    turn: { reach: 1.5, distance: 0.7, grip: 12, swing: 1.2 },
  },
  shot: {
    reach: 1.5,
    minSpeed: 10,
    maxSpeed: 26,
    chargeTime: 0.7,
    instantAngle: 110, // sampai sudut ini (derajat) tembakan langsung dilepas
    maxTurnTime: 0.3, // jeda berbalik saat membelakangi gawang penuh, detik
    postMargin: 0.35, // jarak aman sasaran dari tiang, meter (tiang kini memantulkan bola)
  },
  // fisika tendangan bersama untuk operan dan tembakan
  kick: {
    carry: 0.35, // bagian kecepatan pemain searah tendangan yang menular ke bola
    stancePenalty: { tembak: 0.3, operan: 0.25 }, // pengurangan tenaga saat badan membelakangi arah (180 derajat)
    stanceError: 14, // derajat galat tambahan saat badan membelakangi arah, pada teknik terburuk
    runError: 5, // derajat galat tambahan saat berlari sprint penuh, pada keseimbangan terburuk
    powerError: 5, // derajat galat tambahan pada tenaga tembakan penuh, pada teknik terburuk
    tiredPower: 0.85, // tenaga tendangan saat energi habis
    weightError: 0.2, // galat bobot operan (pecahan kecepatan) pada Passing 1
    pressureWeight: 2, // seberapa tekanan lawan menambah galat bobot (pada Composure 1)
  },
  tackle: {
    aimRange: 2.5, // bola sedekat ini membuat badan diputar ke arahnya
    instantAngle: 20, // derajat, selisih sekecil ini langsung menerjang
    maxTurnTime: 0.25, // waktu memutar jika bola tepat di belakang
    duration: 0.25, // lama terjangan
    speed: 7,
    footDistance: 0.65, // posisi kaki di depan badan
    knockSpeed: 5.5, // kecepatan bola setelah tersapu
    recovery: 0.15, // jeda setelah berhasil
    loseLock: 0.35, // korban tekel tidak bisa mengontrol bola
  },
  shield: {
    range: 2.5, // lawan sedekat ini membuat badan membelakanginya
    mass: 2.5, // pengali bobot saat adu badan
    controlBonus: 0.35, // prioritas perebutan bola
  },
  pass: {
    reach: 1.5, // jarak bola agar bisa mengoper
    // bobot operan dihitung dari fisika: kecepatan rata-rata yang diinginkan menurut jarak
    // (operan pendek pelan, panjang kencang), lalu kecepatan awal agar bola tiba sesuai
    // perlambatannya. Tenaga pengoper membatasi kecepatan awal.
    basePace: 6, // kecepatan rata-rata operan sangat pendek (m/s)
    pacePerMeter: 0.35, // tambahan kecepatan rata-rata per meter jarak
    minPace: 7,
    maxPace: 16,
    minSpeed: 6,
    maxSpeed: 19, // kecepatan awal tertinggi pada tenaga operan 1
    lead: 0.25, // detik perkiraan gerak penerima
    cooldown: 0.3, // jeda sebelum bisa mengontrol bola lagi
    flightReach: 0.7, // jangkauan siapa pun untuk menerima atau memotong operan yang meluncur
    flightEndSpeed: 2.5, // di bawah kecepatan ini operan menjadi bola lepas biasa
    throughSpeed: 3.5, // penerima secepat ini ke gawang lawan dianggap berlari
    throughLead: 0.9, // detik ke depan yang dibidik saat Vision penuh
    throughBonus: 2.5,
    splitReach: 3,
    splitBonus: 1.5,
    safeGap: 0.75, // jarak minimal lawan dari jalur agar operan dianggap layak
    minDistance: 1.2, // rekan sedekat ini tidak dioper
  },
  controlBonus: 0.15, // pemegang bola sebelumnya sedikit diutamakan
  possession: {
    grace: 0.5, // detik penguasaan bertahan setelah bola di luar jangkauan
    maxGap: 2.8, // bola sejauh ini langsung dianggap lepas
  },
  defend: {
    shadowDistance: 1.5, // di dalam jarak tekanan, jadi mengganggu awareness lawan
    pressStop: 0.65, // jarak ke bola tempat press berhenti maju
    pressReach: 1.2, // jarak pusat pemain ke bola agar press bekerja
    winSpeed: 4, // kecepatan bola saat berpindah
  },
  restart: {
    distance: 1.5, // jarak minimal lawan dari bola saat tim lain berhak memulai lagi
  },
  skill: {
    cooldown: 2.5, // jeda antar tipuan
    cost: 0.04, // tenaga yang terpakai
    unlock: 0.3, // setelah gagal, pemain tidak bisa mengontrol bola selama ini
    botchSpeed: 5, // kecepatan bola yang terlepas saat tipuan gagal
  },
  stamina: {
    restRecovery: 0.11, // bagian tenaga per detik saat diam
    activeRecovery: 0.035, // saat lari, membayangi, atau melindungi bola
    tackleCost: 0.07,
    recoverThreshold: 0.25, // setelah habis, sprint baru bisa lagi di titik ini
    tiredBelow: 0.3, // kecepatan mulai turun di bawah tenaga ini
    tiredSpeed: 0.85, // pengali kecepatan saat tenaga nol
    goalRecovery: 0.25, // tambahan tenaga saat jeda gol
    tiredError: 0.6, // galat operan dan tembakan bertambah sebesar ini saat tenaga nol
    tiredStun: 0.6, // jeda gagal tekel bertambah sebesar ini saat tenaga nol
  },
  awareness: {
    contact: 1, // sedekat ini lawan selalu terasa
    range: 2.5, // lawan sedekat ini mulai terasa menekan
  },
  // reaksi, jarak tembak, dan pilihan tekel diturunkan dari atribut (config/stats.ts)
  ai: {
    shootFlight: 0.8, // detik: lama terbang yang dibidik; tenaga tembakan dipilih agar bola tiba sekitar itu
    pressure: 1.5, // lawan sedekat ini dianggap menekan
    tackleCooldown: 2.4, // jeda antar terjangan AI; makin lama, makin jarang bola berpindah lewat tekel
    regroup: 1.8, // jeda menerjang setelah baru kehilangan bola, agar bola tidak bolak-balik tiap detik
    skillGap: 1.5, // pembawa bola menipu jika lawan sedekat ini di depannya
    skillMinFlair: 0.7, // di bawah ini (skala 0..1) AI tidak berani menipu
    paceEnergy: 0.55, // di bawah tenaga ini AI hanya sprint jika mendesak
    paceGap: 7, // pembawa bola yang lawannya sedekat ini dianggap terdesak
    tackleMinEnergy: 0.2, // terlalu lelah untuk menerjang
    sprintResume: 0.25, // setelah berhenti sprint karena lelah, lanjut lagi setelah pulih sebanyak ini
    // bola yang menjauh lebih cepat dari ini sulit dijangkau: tunggu terbuka
    tackleBallSpeed: 4.2,
    // bentuk bertahan sebagai satu unit, dibaca dari bola, gawang, dan rekan (bukan dari lawan):
    // tekan (penekan pertama), lapis (menjaga ruang di belakang penekan), seimbang (sisanya)
    shape: {
      standoff: 4.5, // penekan menjaga jarak ini dari bola di jalur ke gawang sebelum terpicu
      minLine: 5, // tidak pernah lebih dalam dari ini ke garis gawang sendiri
      maxLine: 30, // tidak naik lebih jauh dari gawang sendiri sejauh ini
      sideBias: 0.8, // bagian pergeseran ke sisi bola (0 = di tengah gawang, 1 = sejajar bola)
      coverDepth: 5, // pelapis di belakang penekan sedalam ini
      coverShift: 4, // dan bergeser sejauh ini ke arah tengah gawang
      balanceDepth: 8, // pemain seimbang lebih dalam lagi
      balanceTuck: 0.25, // bergeser sedikit ke sisi bola dari tengah gawang
      balanceSpread: 7, // jarak antar pemain seimbang
      hurry: 5, // lebih jauh dari ini ke posisinya: lari
      arrive: 0.6, // sudah di posisi jika sedekat ini
    },
    // press: hanya satu pemain, hanya saat ada pemicu
    press: {
      range: 9, // pemicu hanya berlaku sedekat ini dengan bola
      stillSpeed: 1.5, // pembawa selambat ini (m/s) dianggap berhenti dan bisa ditekan
      looseTouch: 1.8, // jarak bola dari pembawa yang dianggap sentuhan lepas
      backTurned: 100, // derajat pembawa berpaling dari gawang yang diserangnya
      minEnergy: 0.35, // terlalu lelah untuk press, kecuali bahaya atau bola sudah dekat
      dangerDistance: 14, // bola sedekat ini ke gawang sendiri harus ditutup
      commit: 0.8, // detik tetap merebut setelah terpicu
      goalSideBonus: 3, // meter keutamaan menjadi penekan bagi yang di sisi gawang
    },
    // pelapis saat rekan menekan atau sudah terlewati
    // pelapis terakhir (sendirian di sisi gawang) dan kebiasaan menempel lawan saat Positioning rendah
    cover: {
      looseGap: 1.2, // penjaga buruk berdiri sedekat ini di sisi gawang lawan
      dropDepth: 4, // saat penekan terlewati: jarak dari bola ke arah gawang sendiri
      arrive: 0.3, // sudah di posisi jika sedekat ini
    },
    passCooldown: 1.2,
    passSettle: 0.5, // detik membawa bola sebelum mengoper tanpa tekanan
    passAdvance: 2, // rekan semaju ini (meter) layak dioper walau tidak ditekan
    // rekan tanpa bola saat tim menyerang
    support: {
      step: 1, // jarak antar titik calon
      // near/far: jarak ke bola; back/ahead: posisi relatif bola ke arah gawang lawan
      range: {
        datang: { near: 5, far: 9, back: -7, ahead: 3 },
        tunggu: { near: 7, far: 16, back: -4, ahead: 10 },
        lari: { near: 6, far: 14, back: 0, ahead: 12 },
      },
      pressed: 4, // lawan sedekat ini ke pembawa bola: datang membantu
      runSpace: 5, // lari hanya jika lawan sejauh ini dari pembawa
      facingForward: 0.5, // seberapa lurus pembawa menghadap depan sebelum rekan lari
      marked: 1, // lawan sedekat ini dari saya: lakukan tipuan dulu
      feintTime: 0.45,
      feintReach: 3,
      feintPause: 3,
      // bobot hal yang dibaca saat menilai titik; dikalikan kemampuan Off the ball
      weight: { lane: 3, path: 1.5, lead: 0.8, hidden: 1.5, behind: 1, crowding: 1.5 },
      crowdGap: 5, // sedekat ini dari pembawa (atau posisinya sebentar lagi) dianggap menumpuk
      crowdWeight: 8,
      mateGap: 8, // titik sedekat ini dari rekan pendukung lain dianggap menumpuk
      mateWeight: 6,
      lookAhead: 0.8, // detik perkiraan gerak pembawa
      advanceWeight: 0.4,
      advanceNear: 0.1,
      travelWeight: 0.9, // bobot jarak yang harus ditempuh
      keepWeight: 0.6, // bobot tetap pada tujuan sebelumnya
      behindLine: 0.5, // harus lebih dalam sekian dari lawan paling belakang
      blindAngle: 100, // derajat dari arah bola yang dianggap di luar pandangan lawan
      dribbleLane: 2, // jangan berdiri sedekat ini dari jalur pembawa ke gawang
      blockedLane: 0.6, // jalur operan ke titik tujuan sesempit ini: ganti rencana
      detour: 2.5,
      clearance: 1.1, // memutar jika bola atau lawan sedekat ini dari rute
      hurry: 3, // datang sambil sprint jika masih sejauh ini
      arrive: 0.4,
    },
    shieldTime: 0.6,
    shieldCooldown: 1.5,
  },
  goalPause: 1.5,
} as const
