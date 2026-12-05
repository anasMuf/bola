/** Semua angka "rasa main" ada di sini. Satuan: meter, detik. */
export const TUNING = {
  pitch: { length: 20, width: 12, goalWidth: 1.5, postRadius: 0.08 }, // tiang gawang memantulkan bola
  player: {
    radius: 0.4,
    runSpeed: 3.6,
    sprintSpeed: 5.4,
    shieldSpeed: 1.6,
  },
  ball: {
    radius: 0.18,
    friction: 3, // perlambatan m/s^2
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
    minSpeed: 7,
    maxSpeed: 17,
    chargeTime: 0.7,
    instantAngle: 110, // sampai sudut ini (derajat) tembakan langsung dilepas
    maxTurnTime: 0.3, // jeda berbalik saat membelakangi gawang penuh, detik
    anglePenalty: 0.3, // pengurangan tenaga maksimum akibat sudut badan
    postMargin: 0.2, // jarak aman sasaran dari tiang, meter (tiang kini memantulkan bola)
  },
  tackle: {
    aimRange: 2.5, // bola sedekat ini membuat badan diputar ke arahnya
    instantAngle: 20, // derajat, selisih sekecil ini langsung menerjang
    maxTurnTime: 0.25, // waktu memutar jika bola tepat di belakang
    duration: 0.25, // lama terjangan
    speed: 5.2,
    footDistance: 0.65, // posisi kaki di depan badan
    knockSpeed: 4, // kecepatan bola setelah tersapu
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
    minSpeed: 6,
    maxSpeed: 14,
    speedFactor: 1.4, // kecepatan operan per meter jarak
    lead: 0.25, // detik perkiraan gerak penerima
    cooldown: 0.3, // jeda sebelum bisa mengontrol bola lagi
    flightReach: 0.7, // jangkauan siapa pun untuk menerima atau memotong operan yang meluncur
    flightEndSpeed: 2.5, // di bawah kecepatan ini operan menjadi bola lepas biasa
    throughSpeed: 2.5, // penerima secepat ini ke gawang lawan dianggap berlari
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
    winSpeed: 3, // kecepatan bola saat berpindah
  },
  restart: {
    distance: 1.5, // jarak minimal lawan dari bola saat tim lain berhak memulai lagi
  },
  skill: {
    cooldown: 2.5, // jeda antar tipuan
    cost: 0.04, // tenaga yang terpakai
    unlock: 0.3, // setelah gagal, pemain tidak bisa mengontrol bola selama ini
    botchSpeed: 3.5, // kecepatan bola yang terlepas saat tipuan gagal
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
    shootCharge: 0.3, // lama menahan tombol tembak
    pressure: 1.5, // lawan sedekat ini dianggap menekan
    tackleCooldown: 2.4, // jeda antar terjangan AI; makin lama, makin jarang bola berpindah lewat tekel
    regroup: 1.8, // jeda menerjang setelah baru kehilangan bola, agar bola tidak bolak-balik tiap detik
    skillGap: 1.5, // pembawa bola menipu jika lawan sedekat ini di depannya
    skillMinFlair: 0.7, // di bawah ini (skala 0..1) AI tidak berani menipu
    paceEnergy: 0.55, // di bawah tenaga ini AI hanya sprint jika mendesak
    paceGap: 4.5, // pembawa bola yang lawannya sedekat ini dianggap terdesak
    tackleMinEnergy: 0.2, // terlalu lelah untuk menerjang
    sprintResume: 0.25, // setelah berhenti sprint karena lelah, lanjut lagi setelah pulih sebanyak ini
    // bola yang menjauh lebih cepat dari ini sulit dijangkau: tunggu terbuka
    tackleBallSpeed: 3,
    // bentuk dasar tanpa bola: dua pemain segaris di sisi gawang dari bola
    block: {
      depth: 2.6, // jarak garis dari bola ke arah gawang sendiri
      spacing: 3.4, // lebar antar pemain
      shift: 0.7, // bagian pergeseran blok mengikuti sisi bola
      minLine: 4, // garis tidak mundur melewati jarak ini dari gawang sendiri
      laneShade: 0.7, // sejauh ini pemain di sisi lawan bergeser ke jalur operan
      arrive: 0.35, // sudah di posisi jika sedekat ini
    },
    // press: hanya satu pemain, hanya saat ada pemicu
    press: {
      range: 3.4, // pemicu hanya berlaku sedekat ini dengan bola
      stillSpeed: 1, // pembawa selambat ini (m/s) dianggap berhenti dan bisa ditekan
      looseTouch: 1.15, // jarak bola dari pembawa yang dianggap sentuhan lepas
      backTurned: 100, // derajat pembawa berpaling dari gawang yang diserangnya
      minEnergy: 0.35, // terlalu lelah untuk press, kecuali bahaya atau bola sudah dekat
      dangerDistance: 5.5, // bola sedekat ini ke gawang sendiri harus ditutup
      commit: 0.8, // detik tetap merebut setelah terpicu
      goalSideBonus: 1.5, // meter keutamaan menjadi penekan bagi yang di sisi gawang
      mateNear: 1.6, // rekan sedekat ini dengan bola dianggap sedang menekan
    },
    // pelapis saat rekan menekan atau sudah terlewati
    cover: {
      looseGap: 1.2, // penjaga buruk berdiri sedekat ini di sisi gawang lawan
      laneShare: 0.45, // bagian jalur diukur dari lawan yang dijaga
      minFromMark: 1.5,
      maxFromMark: 3,
      minFromBall: 1.5, // tidak ikut menumpuk di pembawa bola
      dropDepth: 1.8, // saat penekan terlewati: jarak dari bola ke arah gawang sendiri
      depth: 2.2, // diagonal: sedalam ini di belakang bola
      spread: 1.6, // diagonal: sejauh ini ke samping, ke arah tengah atau lawan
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
        datang: { near: 2.5, far: 4.5, back: -3.5, ahead: 1.5 },
        tunggu: { near: 3.5, far: 8, back: -2, ahead: 5 },
        lari: { near: 3, far: 6.5, back: 0, ahead: 6 },
      },
      pressed: 2.6, // lawan sedekat ini ke pembawa bola: datang membantu
      runSpace: 3, // lari hanya jika lawan sejauh ini dari pembawa
      facingForward: 0.5, // seberapa lurus pembawa menghadap depan sebelum rekan lari
      marked: 1, // lawan sedekat ini dari saya: lakukan tipuan dulu
      feintTime: 0.45,
      feintReach: 2,
      feintPause: 3,
      // bobot hal yang dibaca saat menilai titik; dikalikan kemampuan Off the ball
      weight: { lane: 3, path: 1.5, lead: 0.8, hidden: 1.5, behind: 1, crowding: 1.5 },
      crowdGap: 3, // sedekat ini dari pembawa (atau posisinya sebentar lagi) dianggap menumpuk
      crowdWeight: 8,
      mateGap: 4, // titik sedekat ini dari rekan pendukung lain dianggap menumpuk
      mateWeight: 6,
      lookAhead: 0.8, // detik perkiraan gerak pembawa
      advanceWeight: 0.4,
      advanceNear: 0.1,
      travelWeight: 0.9, // bobot jarak yang harus ditempuh
      keepWeight: 0.6, // bobot tetap pada tujuan sebelumnya
      behindLine: 0.5, // harus lebih dalam sekian dari lawan paling belakang
      blindAngle: 100, // derajat dari arah bola yang dianggap di luar pandangan lawan
      dribbleLane: 1.2, // jangan berdiri sedekat ini dari jalur pembawa ke gawang
      blockedLane: 0.6, // jalur operan ke titik tujuan sesempit ini: ganti rencana
      detour: 1.6,
      clearance: 1.1, // memutar jika bola atau lawan sedekat ini dari rute
      hurry: 1.5, // datang sambil sprint jika masih sejauh ini
      arrive: 0.4,
    },
    shieldTime: 0.6,
    shieldCooldown: 1.5,
  },
  goalPause: 1.5,
} as const
