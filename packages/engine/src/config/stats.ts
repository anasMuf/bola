import { type Attributes, createAttributes } from '../entities/attributes'
import { clamp, lerp } from '../math'

const degrees = (value: number) => (value * Math.PI) / 180

/**
 * Sebaran tembakan: turun lebih curam di nilai rendah, sehingga atribut tinggi tetap akurat
 * dari jarak dekat. Sebaran sudut tetap berarti makin jauh makin meleset.
 */
const shotSpread = (shooting: number) => {
  const t = clamp((shooting - 1) / 98, 0, 1)
  return degrees(18) * (1 - t) ** 1.5
}

/**
 * Pemetaan atribut ke angka permainan: [nilai pada atribut 1, nilai pada atribut 99].
 * Atribut sekitar 65 kira-kira sama dengan rasa prototipe sebelum ada atribut.
 */
const computeStats = (a: Attributes) => {
  const map = (attribute: number, low: number, high: number) =>
    lerp(low, high, clamp((attribute - 1) / 98, 0, 1))

  return {
    // fisik
    runFactor: map(a.speed, 0.9, 1.055), // pengali kecepatan lari
    sprintFactor: map(a.speed, 0.82, 1.095), // pengali top speed
    sprintDuration: map(a.stamina, 3.5, 10), // detik sprint penuh sampai habis
    recovery: map(a.stamina, 0.7, 1.2), // pengali pemulihan
    acceleration: map(a.acceleration, 9, 23),
    turnRate: map(a.agility, 5.5, 15.5),
    turnTimeScale: map(a.agility, 1.8, 0.6),
    shieldTurnRate: map(a.agility, 3.5, 10.5),
    mass: map(a.strength, 0.35, 1.35),
    // teknik
    dribbleDistance: map(a.dribbling, 1.35, 0.82), // pengali jarak bola dari kaki
    dribbleGrip: map(a.dribbling, 0.5, 1.27), // pengali daya lengket
    carryFactor: map(a.dribbling, 0.8, 0.92),
    touchLimit: map(a.firstTouch, 5, 22), // kecepatan bola yang masih bisa diredam
    touchBounce: map(a.firstTouch, 0.7, 0.25),
    touchLock: map(a.firstTouch, 0.3, 0.08),
    shotError: shotSpread(a.shooting),
    passError: map(a.passing, degrees(28), 0), // galat arah operan
    // tenaga tendangan: kaki yang kuat dan teknik yang baik
    shotPower: map(a.strength * 0.6 + a.shooting * 0.4, 0.82, 1.12),
    passPower: map(a.strength * 0.4 + a.passing * 0.6, 0.75, 1.15),
    weightError: map(a.passing, 1, 0.1), // pengali galat bobot operan
    technique: map(a.shooting, 1, 0.25), // pengali galat sudut dan tenaga pada tembakan
    passTechnique: map(a.passing, 1, 0.25), // pengali galat sudut badan pada operan
    balance: map(a.agility, 1, 0.4), // pengali galat saat menendang sambil berlari
    footRadius: map(a.tackling, 0.22, 0.42),
    missStun: map(a.tackling, 0.8, 0.42),
    pressTime: map(a.tackling, 0.45, 0.14), // lama menempel sampai bola direbut
    pressResist: map(a.dribbling, 0.6, 1.35),
    shadowSpeed: map(a.agility, 2.7, 3.7),
    readDelay: map(a.anticipation, 0.4, 0.05), // jeda membaca gerak bola saat bertahan
    // mental
    fieldOfView: map(a.vision, 120, 230), // derajat sudut pandang
    passRange: map(a.vision, 16, 26), // jarak operan yang masih terlihat
    // AI tanpa bola: seberapa lawan diperhitungkan saat mencari ruang (1 pada atribut 65)
    spaceRead: (clamp(a.offTheBall - 1, 0, 98) / 64) ** 3,
    planHold: map(a.decision, 1.6, 0.7), // detik rekan tanpa bola memegang satu rencana
    coverSkill: map(a.positioning, 0, 1), // AI: 0 menempel lawan, 1 tepat di jalur dan melapisi
    passForesight: map(a.vision, 0, 1), // seberapa gerak lawan diperhitungkan saat menilai jalur
    awarenessRadius: map(a.anticipation, 6, 18),
    reaction: map(a.anticipation, 0.32, 0.1),
    pressureShrink: map(a.composure, 0.5, 0.05),
    pressureError: map(a.composure, degrees(14), 0),
    pressureWeight: map(a.composure, 1, 0.1), // pengali galat bobot operan saat ditekan
    // Decision tinggi membaca peluang: berani menembak dari jauh dan lewat celah sempit, serta
    // menutup bola dari lebih jauh. Rendah ragu-ragu. (Arah sebaliknya terbukti merugikan.)
    pressReach: map(a.decision, 1.4, 3), // AI merebut tanpa pemicu jika bola sedekat ini
    shootRange: map(a.decision, 12, 22),
    laneGap: map(a.decision, 1.05, 0.35),
    tackleRange: map(a.decision, 2.1, 1.4),
    skillWindow: map(a.flair, 0.15, 0.4), // detik bola tak bisa direbut selama tipuan
    skillDodge: map(a.flair, 0.35, 0.8), // meter bergeser saat menipu
    skillBotch: map(a.flair, 0.45, 0.05), // peluang tipuan gagal dan bola terlepas
    skillDaring: clamp((a.flair - 1) / 98, 0, 1), // AI hanya menipu jika cukup berani
    staminaReserve: map(a.decision, 0.02, 0.3), // AI berhenti sprint di bawah tenaga ini
    readsFeint: a.decision >= 55, // menunggu tipuan selesai, tidak menerjang saat bola dilindungi
    tacklesBlindly: a.decision < 40, // tetap menekel walau terhalang badan
  }
}

type Cached = { values: number[]; stats: ReturnType<typeof computeStats> }

const KEYS = Object.keys(createAttributes()) as (keyof Attributes)[]
const cache = new WeakMap<Attributes, Cached>()

/**
 * Hasil `computeStats` disimpan per objek atribut karena dipanggil berkali-kali tiap frame.
 * Dihitung ulang jika ada nilai atribut yang berubah.
 */
export const statsOf = (a: Attributes): Readonly<Cached['stats']> => {
  const hit = cache.get(a)
  if (hit && KEYS.every((key, index) => a[key] === hit.values[index])) return hit.stats
  const stats = computeStats(a)
  cache.set(a, { values: KEYS.map((key) => a[key]), stats })
  return stats
}
