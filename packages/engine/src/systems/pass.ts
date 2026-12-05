import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Player } from '../entities/player'
import type { EventLog } from '../events'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, fromAngle, length, type Vec } from '../math'
import { goalTarget } from './aim'
import { awarenessOf } from './awareness'
import { phaseOf, releaseBall } from './possession'
import { nextNoise } from './rng'
import { fatigueError } from './stamina'

const unit = (v: Vec): Vec => {
  const size = length(v) || 1
  return { x: v.x / size, y: v.y / size }
}

const direction = (input: Input): Vec => ({
  x: Number(input.right) - Number(input.left),
  y: Number(input.down) - Number(input.up),
})

/** Kecepatan operan mengikuti jarak, dikali tenaga operan pengumpan. */
const passSpeed = (distance: number, pace: number) =>
  clamp(distance * TUNING.pass.speedFactor, TUNING.pass.minSpeed, TUNING.pass.maxSpeed) * pace

/** Rekan sedang berlari ke gawang lawan sehingga operan ke ruang di depannya masuk akal. */
export const isRunningForward = (mate: Player, passer: Player) => {
  const goal = goalTarget(passer.team, NO_INPUT)
  const toGoal = unit({ x: goal.x - mate.position.x, y: goal.y - mate.position.y })
  return mate.velocity.x * toGoal.x + mate.velocity.y * toGoal.y > TUNING.pass.throughSpeed
}

/**
 * Titik sasaran operan. Dengan tombol through ball, penerima yang sedang berlari ke gawang
 * lawan dibidik ke ruang di depannya, bukan ke kakinya; seberapa jauh ke depan bergantung pada Vision pengumpan, yang rendah
 * hanya mengincar kaki penerima sehingga bola tertinggal.
 */
export const aimPoint = (mate: Player, passer: Player, through = false): Vec => {
  const running = through && isRunningForward(mate, passer)
  const sight = statsOf(passer.attributes).passForesight
  const lead = running
    ? TUNING.pass.lead + (TUNING.pass.throughLead - TUNING.pass.lead) * sight
    : TUNING.pass.lead
  return {
    x: clamp(mate.position.x + mate.velocity.x * lead, 0.5, TUNING.pitch.length - 0.5),
    y: clamp(mate.position.y + mate.velocity.y * lead, 0.5, TUNING.pitch.width - 0.5),
  }
}

/** Jalur melewati di antara dua lawan: ada lawan di kedua sisinya dan tidak ada yang memotong. */
const splitsDefenders = (ball: Vec, aim: Vec, rivals: Player[]) => {
  const heading = unit({ x: aim.x - ball.x, y: aim.y - ball.y })
  const total = length({ x: aim.x - ball.x, y: aim.y - ball.y })
  let left = false
  let right = false
  for (const rival of rivals) {
    const dx = rival.position.x - ball.x
    const dy = rival.position.y - ball.y
    const along = dx * heading.x + dy * heading.y
    if (along < 0 || along > total) continue
    const side = dx * heading.y - dy * heading.x
    if (Math.abs(side) > TUNING.pass.splitReach) continue
    if (side > 0) left = true
    else right = true
  }
  return left && right
}

/**
 * Jarak terdekat lawan ke jalur bola. `foresight` 0 hanya melihat posisi lawan sekarang,
 * 1 memperhitungkan posisinya saat bola lewat di dekatnya. `pace` adalah pengali kecepatan operan.
 */
export const laneClearance = (ball: Vec, aim: Vec, rival: Player, foresight: number, pace = 1) => {
  const total = length({ x: aim.x - ball.x, y: aim.y - ball.y })
  const heading = unit({ x: aim.x - ball.x, y: aim.y - ball.y })
  const along = clamp(
    (rival.position.x - ball.x) * heading.x + (rival.position.y - ball.y) * heading.y,
    0,
    total,
  )
  const time = (along / passSpeed(total, pace)) * foresight
  const expected = {
    x: rival.position.x + rival.velocity.x * time,
    y: rival.position.y + rival.velocity.y * time,
  }
  return distanceToSegment(expected, ball, aim)
}

/**
 * Rekan hanya terlihat jika ada dalam sudut pandang pengoper (Vision), yang menyempit saat
 * ditekan menurut Composure. Rekan yang sangat dekat selalu terlihat.
 */
export const inView = (player: Player, mate: Player, rivals: Player[]) => {
  const dx = mate.position.x - player.position.x
  const dy = mate.position.y - player.position.y
  if (length({ x: dx, y: dy }) <= TUNING.awareness.contact) return true
  const nearest = rivals.reduce<Player | null>(
    (best, rival) =>
      !best ||
      length({ x: rival.position.x - player.position.x, y: rival.position.y - player.position.y }) <
        length({ x: best.position.x - player.position.x, y: best.position.y - player.position.y })
        ? rival
        : best,
    null,
  )
  const { angle } = awarenessOf(player, nearest ? nearest.position : { x: 1e3, y: 1e3 })
  const diff = Math.atan2(dy, dx) - player.facing
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) <= angle / 2
}

/**
 * Sasaran operan terbaik: jalur paling terbuka, maju ke gawang, cocok dengan arah
 * tombol, dan jarak yang wajar. Vision menentukan jarak jangkauan dan seberapa tepat
 * jalur dinilai (akurasi tendangannya diatur Passing): pemain ber-Vision tinggi memperhitungkan gerak lawan.
 */
/**
 * Rekan yang dituju. `strict` untuk AI: hanya rekan yang terlihat, terjangkau, dan jalurnya
 * layak. Tanpa `strict` (pemain manusia) operan bisa dilakukan kapan saja: rekan terbaik tetap
 * dipilih, dan fisika yang menentukan bola sampai atau dicegat lawan.
 */
export const passTarget = (
  match: MatchState,
  player: Player,
  input: Input,
  strict = true,
): Player | null => {
  if (phaseOf(match, player.team) !== 'attack') return null
  const stats = statsOf(player.attributes)
  const ball = match.ball.position
  const goal = goalTarget(player.team, NO_INPUT)
  const forward = unit({ x: goal.x - player.position.x, y: goal.y - player.position.y })
  const bias = direction(input)
  const biasUnit = length(bias) > 0 ? unit(bias) : null
  const rivals = match.players.filter((rival) => rival.team !== player.team)

  let best: { player: Player; score: number } | null = null
  for (const mate of match.players) {
    if (mate === player || mate.team !== player.team) continue
    const toMate = { x: mate.position.x - ball.x, y: mate.position.y - ball.y }
    const distance = length(toMate)
    if (strict) {
      if (distance < TUNING.pass.minDistance || distance > stats.passRange) continue
      if (input.through && !inView(player, mate, rivals)) continue
    }

    const aim = aimPoint(mate, player, input.through)
    let lane = Number.POSITIVE_INFINITY
    for (const rival of rivals) {
      lane = Math.min(lane, laneClearance(ball, aim, rival, stats.passForesight, stats.passPace))
    }
    if (strict && lane < TUNING.pass.safeGap) continue

    const toMateUnit = unit(toMate)
    const forwardness = toMateUnit.x * forward.x + toMateUnit.y * forward.y
    const alignment = biasUnit ? toMateUnit.x * biasUnit.x + toMateUnit.y * biasUnit.y : 0
    // makin longgar penjagaan lawan di sekitar rekan, makin baik sasaran
    let marking = Number.POSITIVE_INFINITY
    for (const rival of rivals) {
      marking = Math.min(
        marking,
        length({ x: mate.position.x - rival.position.x, y: mate.position.y - rival.position.y }),
      )
    }
    // operan ke ruang di depan penerima yang menembus dua lawan: hanya terlihat oleh Vision tinggi
    const through =
      input.through && length({ x: aim.x - mate.position.x, y: aim.y - mate.position.y }) > 1
    const split = through && splitsDefenders(ball, aim, rivals) ? TUNING.pass.splitBonus : 0
    const score =
      (through ? TUNING.pass.throughBonus * stats.passForesight : 0) +
      split * stats.passForesight +
      Math.min(lane, 6) * 1.4 +
      forwardness * 2.4 +
      alignment * 2.6 +
      Math.min(marking, 4) * 0.5 -
      Math.abs(distance - 5) * 0.12
    if (!best || score > best.score) best = { player: mate, score }
  }
  return best?.player ?? null
}

/** Operan sekali tekan. Kembalikan true jika bola dilepas. */
export const tryPass = (
  match: MatchState,
  player: Player,
  input: Input,
  log?: EventLog,
): boolean => {
  if (match.controller === null || match.players[match.controller] !== player) return false
  if (phaseOf(match, player.team) !== 'attack') return false

  const { ball } = match
  const gap = length({
    x: ball.position.x - player.position.x,
    y: ball.position.y - player.position.y,
  })
  if (gap > TUNING.pass.reach) return false

  // AI hanya mengoper bila jalurnya layak; manusia bisa mengoper kapan saja
  const target = passTarget(match, player, input) ?? passTarget(match, player, input, false)
  if (!target) return false

  const stats = statsOf(player.attributes)
  const aimAt = aimPoint(target, player, input.through)
  const toAim = { x: aimAt.x - ball.position.x, y: aimAt.y - ball.position.y }
  const ideal = Math.atan2(toAim.y, toAim.x)
  const angle = ideal + nextNoise(match) * stats.passError * fatigueError(player)
  const aim = fromAngle(angle)
  const distance = length(toAim)
  const speed = passSpeed(distance, stats.passPace)

  ball.velocity = { x: aim.x * speed, y: aim.y * speed }
  player.touchCooldown = TUNING.pass.cooldown
  player.charging = false
  player.charge = 0
  player.pending = null
  match.lastTouch = player.team
  releaseBall(match)
  match.passTeam = player.team
  log?.push({
    type: 'operan',
    by: match.players.indexOf(player),
    to: match.players.indexOf(target),
    ideal,
    actual: angle,
    distance,
    through:
      input.through &&
      length({ x: aimAt.x - target.position.x, y: aimAt.y - target.position.y }) > 1,
    pressed: match.players.some(
      (rival) =>
        rival.team !== player.team &&
        length({
          x: rival.position.x - player.position.x,
          y: rival.position.y - player.position.y,
        }) < 1.8,
    ),
    clearance: Math.min(
      ...match.players
        .filter((rival) => rival.team !== player.team)
        .map((rival) => laneClearance(ball.position, aimAt, rival, 1, stats.passPace)),
    ),
    from: { ...ball.position },
    aim: aimAt,
    players: match.players.map((other) => ({ ...other.position })),
    react: match.players.map(() => Number.POSITIVE_INFINITY),
    closest: match.players.map(() => Number.POSITIVE_INFINITY),
    result: null,
    receiver: null,
  })
  return true
}
