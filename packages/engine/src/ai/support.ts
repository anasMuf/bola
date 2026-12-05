/**
 * Rekan tanpa bola saat timnya menyerang, dalam dua langkah:
 * 1. di mana ruangnya (`chooseSpot`),
 * 2. bagaimana ke sana (`intentFor` dan `support`).
 * Hanya memakai posisi lawan yang disadari.
 */
import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Player } from '../entities/player'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, length, type Vec } from '../math'
import { goalTarget } from '../systems/aim'
import { steer, sub, unit } from './shared'

/**
 * - datang: pembawa ditekan, jadi mendekat sebagai opsi aman
 * - tunggu: pembawa punya waktu, jadi diam di ruang yang sulit dilihat lawan
 * - lari: pembawa menghadap ke depan, jadi meledak ke belakang garis
 * - tipu: dijaga dekat, menjauh sebentar sebelum meminta bola
 */
export type Intent = 'datang' | 'tunggu' | 'lari' | 'tipu'

export type SupportPlan = {
  intent: Intent
  spot: Vec
  time: number // sisa waktu memegang rencana
  feintWait: number // sisa jeda sebelum boleh menipu lagi
}

type Scene = {
  me: Player
  ball: Vec
  carrier: Player | null
  rivals: Vec[]
  mates: Vec[] // rekan lain tanpa bola (posisi saat ini)
  goal: Vec
  toGoal: 1 | -1 // arah serang pada sumbu panjang lapangan
}

const sceneOf = (state: MatchState, me: Player, rivals: Vec[]): Scene => {
  const goal = goalTarget(me.team, NO_INPUT)
  const holder = state.controller !== null ? state.players[state.controller] : undefined
  const carrier = holder && holder.team === me.team && holder !== me ? holder : null
  return {
    me,
    ball: state.ball.position,
    carrier,
    rivals,
    mates: state.players
      .filter((p) => p.team === me.team && p !== me && p !== carrier)
      .map((p) => p.position),
    goal,
    toGoal: goal.x > TUNING.pitch.length / 2 ? 1 : -1,
  }
}

/** Posisi pembawa bola sebentar lagi, untuk menyadari bahwa ia sedang mendekat. */
const carrierAhead = ({ carrier }: Scene): Vec | null =>
  carrier && {
    x: carrier.position.x + carrier.velocity.x * TUNING.ai.support.lookAhead,
    y: carrier.position.y + carrier.velocity.y * TUNING.ai.support.lookAhead,
  }

/** Seberapa menumpuk sebuah titik dengan pembawa bola (0 = lega, 1 = menempel). */
const crowdOf = (point: Vec, scene: Scene) => {
  const { carrier } = scene
  const ahead = carrierAhead(scene)
  if (!carrier || !ahead) return 0
  const gap = Math.min(length(sub(point, carrier.position)), length(sub(point, ahead)))
  return clamp(1 - gap / TUNING.ai.support.crowdGap, 0, 1)
}

/** Seberapa menumpuk sebuah titik dengan rekan pendukung lain (0 = lega, 1 = menempel). */
const mateCrowdOf = (point: Vec, { mates }: Scene) =>
  clamp(1 - nearestGap(point, mates) / TUNING.ai.support.mateGap, 0, 1)

const nearestGap = (point: Vec, others: Vec[]) =>
  others.reduce(
    (best, other) => Math.min(best, length(sub(other, point))),
    Number.POSITIVE_INFINITY,
  )

const laneGap = (spot: Vec, { ball, rivals }: Scene) =>
  rivals.reduce(
    (best, rival) => Math.min(best, distanceToSegment(rival, ball, spot)),
    Number.POSITIVE_INFINITY,
  )

/** Jarak ke garis gawang lawan. */
const depthOf = (point: Vec, { goal }: Scene) => Math.abs(goal.x - point.x)

/** Kedalaman lawan paling belakang: titik yang lebih dalam dari ini ada di belakang garis. */
const lineDepth = (scene: Scene) =>
  scene.rivals.reduce(
    (best, rival) => Math.min(best, depthOf(rival, scene)),
    TUNING.pitch.length as number,
  )

/** Lawan harus berpaling dari bola untuk melihat titik ini. */
const isBlindSide = (spot: Vec, rival: Vec, ball: Vec) => {
  const toBall = unit(sub(ball, rival))
  const toSpot = unit(sub(spot, rival))
  const limit = Math.cos((TUNING.ai.support.blindAngle * Math.PI) / 180)
  return toBall.x * toSpot.x + toBall.y * toSpot.y < limit
}

const scoreSpot = (
  spot: Vec,
  intent: Intent,
  scene: Scene,
  line: number,
  last: Vec | undefined,
) => {
  const cfg = TUNING.ai.support
  const { me, ball, rivals, goal, toGoal } = scene
  // Off the ball menentukan seberapa besar bobot lawan
  const { spaceRead } = statsOf(me.attributes)
  const travel = length(sub(spot, me.position))
  const open = nearestGap(spot, rivals)
  const halfway = { x: (me.position.x + spot.x) / 2, y: (me.position.y + spot.y) / 2 }
  // keunggulan waktu: lawan lebih jauh dari titik itu daripada saya
  const lead = clamp(open - travel * 0.5, 0, 4)
  let marker: Vec | undefined
  for (const rival of rivals) {
    if (!marker || length(sub(rival, spot)) < length(sub(marker, spot))) marker = rival
  }
  const hidden = marker && isBlindSide(spot, marker, ball) ? 1 : 0
  const behind = depthOf(spot, scene) < line - cfg.behindLine ? 1 : 0
  const w = cfg.weight
  const reading =
    Math.min(laneGap(spot, scene), 2) * w.lane +
    // sudah bisa dioper di tengah perjalanan ke sana
    Math.min(laneGap(halfway, scene), 2) * w.path +
    lead * w.lead +
    hidden * (intent === 'tunggu' ? w.hidden : w.hidden / 3) +
    behind * w.behind
  const advance = (spot.x - ball.x) * toGoal
  // jangan menutupi jalur dribel pembawa bola ke gawang (juga bagian dari membaca ruang)
  const crowding = distanceToSegment(spot, ball, goal) < cfg.dribbleLane ? w.crowding : 0
  // jangan berubah arah hanya karena titik lain sedikit lebih baik
  const drift = last ? Math.min(length(sub(spot, last)), 3) * cfg.keepWeight : 0
  return (
    (reading - crowding) * spaceRead -
    // sadar menumpuk dengan rekan: tidak bergantung pada Off the ball
    crowdOf(spot, scene) * cfg.crowdWeight -
    mateCrowdOf(spot, scene) * cfg.mateWeight +
    advance * (intent === 'datang' ? cfg.advanceNear : cfg.advanceWeight) -
    travel * cfg.travelWeight -
    drift
  )
}

/** Titik terbaik untuk niat tertentu, dicari di sekitar daerah serang. */
export const chooseSpot = (intent: Intent, scene: Scene, last?: Vec): Vec | null => {
  const cfg = TUNING.ai.support
  const { length: long, width } = TUNING.pitch
  const range = cfg.range[intent === 'tipu' ? 'datang' : intent]
  const line = lineDepth(scene)
  let best: { spot: Vec; score: number } | null = null
  for (let x = 1; x <= long - 1; x += cfg.step) {
    for (let y = 1; y <= width - 1; y += cfg.step) {
      const spot = { x, y }
      const distance = length(sub(spot, scene.ball))
      if (distance < range.near || distance > range.far) continue
      const advance = (x - scene.ball.x) * scene.toGoal
      if (advance < range.back || advance > range.ahead) continue
      if (intent === 'lari' && depthOf(spot, scene) > line - cfg.behindLine) continue
      const score = scoreSpot(spot, intent, scene, line, last)
      if (!best || score > best.score) best = { spot, score }
    }
  }
  return best?.spot ?? null
}

/** Niat gerak dari situasi pembawa bola. */
export const intentFor = (scene: Scene): Intent => {
  const cfg = TUNING.ai.support
  const { carrier, ball, rivals, toGoal } = scene
  if (!carrier) return 'tunggu'
  if (nearestGap(carrier.position, rivals) < cfg.pressed) return 'datang'
  const facingGoal = Math.cos(carrier.facing) * toGoal > cfg.facingForward
  const controlled = length(sub(ball, carrier.position)) < TUNING.ai.press.looseTouch
  const free = nearestGap(carrier.position, rivals) > cfg.runSpace
  return facingGoal && controlled && free ? 'lari' : 'tunggu'
}

/** Rute memutar jika bola (atau lawan) ada di tengah jalan menuju titik. */
const route = (spot: Vec, scene: Scene): Vec => {
  const cfg = TUNING.ai.support
  const { me, ball, rivals } = scene
  const path = sub(spot, me.position)
  if (length(path) < cfg.detour) return spot
  for (const [index, obstacle] of [ball, ...rivals].entries()) {
    const toObstacle = sub(obstacle, me.position)
    const along = (toObstacle.x * path.x + toObstacle.y * path.y) / (length(path) || 1)
    if (along <= 0 || along >= length(path)) continue
    if (distanceToSegment(obstacle, me.position, spot) >= cfg.clearance) continue
    const heading = unit(path)
    const across = { x: -heading.y, y: heading.x }
    // memutar lewat sisi yang menjauhi bola; terhadap bola, sisi tempat saya sudah berada
    const reference = index === 0 ? sub(me.position, obstacle) : sub(obstacle, ball)
    const side = across.x * reference.x + across.y * reference.y >= 0 ? 1 : -1
    return {
      x: clamp(obstacle.x + across.x * side * cfg.detour, 0.5, TUNING.pitch.length - 0.5),
      y: clamp(obstacle.y + across.y * side * cfg.detour, 0.5, TUNING.pitch.width - 0.5),
    }
  }
  return spot
}

/** Gerak menjauh dari penjaga, sedikit ke arah gawang, sebelum berbalik meminta bola. */
const feintSpot = (scene: Scene): Vec => {
  const { me, rivals, toGoal } = scene
  let marker = rivals[0] ?? me.position
  for (const rival of rivals) {
    if (length(sub(rival, me.position)) < length(sub(marker, me.position))) marker = rival
  }
  const away = unit(sub(me.position, marker))
  const reach = TUNING.ai.support.feintReach
  return {
    x: clamp(me.position.x + (away.x + toGoal) * reach * 0.5, 1, TUNING.pitch.length - 1),
    y: clamp(me.position.y + away.y * reach, 1, TUNING.pitch.width - 1),
  }
}

/** Perlu rencana baru? Rencana dipegang sampai habis, kecuali situasinya jelas berubah. */
const isStale = (plan: SupportPlan, wanted: Intent, scene: Scene) => {
  if (plan.time <= 0) return true
  // pembawa mendekat ke saya atau ke titik tujuan: cari ruang lain
  if (crowdOf(plan.spot, scene) > 0 || crowdOf(scene.me.position, scene) > 0) return true
  if (plan.intent === 'tipu') return false
  // pembawa mendadak ditekan, atau siap mengirim bola ke depan: bereaksi segera
  if (wanted !== plan.intent && wanted !== 'tunggu') return true
  return laneGap(plan.spot, scene) < TUNING.ai.support.blockedLane
}

/** Rencana berikutnya, atau null jika tidak ada titik yang bisa dipilih. */
export const planSupport = (
  state: MatchState,
  me: Player,
  rivals: Vec[],
  previous: SupportPlan | null,
): SupportPlan | null => {
  const cfg = TUNING.ai.support
  const scene = sceneOf(state, me, rivals)
  const wanted = intentFor(scene)
  if (previous && !isStale(previous, wanted, scene)) return previous

  const marked = nearestGap(me.position, rivals) < cfg.marked
  const fooled = previous?.intent === 'tipu'
  const feintWait = previous?.feintWait ?? 0
  if (marked && !fooled && feintWait <= 0 && scene.carrier && wanted === 'tunggu') {
    const spot = feintSpot(scene)
    return { intent: 'tipu', spot, time: cfg.feintTime, feintWait: cfg.feintPause }
  }
  // setelah tipuan: berbalik meminta bola
  const intent = fooled && wanted === 'tunggu' ? 'datang' : wanted
  const last = previous && !fooled ? previous.spot : undefined
  // belum ada ruang di belakang garis: tunggu dulu
  const run = chooseSpot(intent, scene, last)
  const spot = run ?? chooseSpot('tunggu', scene, last)
  if (!spot) return null
  // Decision rendah lebih lama bertahan pada rencana yang sudah usang
  const time = statsOf(me.attributes).planHold
  return { intent: run ? intent : 'tunggu', spot, time, feintWait }
}

/** Input untuk menjalankan rencana: lari meledak, menunggu sambil menyimpan tenaga. */
export const followPlan = (
  state: MatchState,
  me: Player,
  rivals: Vec[],
  plan: SupportPlan,
): Input => {
  const cfg = TUNING.ai.support
  const gap = length(sub(plan.spot, me.position))
  if (gap < cfg.arrive) return { ...NO_INPUT }
  const next = route(plan.spot, sceneOf(state, me, rivals))
  const sprint = plan.intent === 'lari' || (plan.intent === 'datang' && gap > cfg.hurry)
  return { ...steer(sub(next, me.position)), sprint }
}
