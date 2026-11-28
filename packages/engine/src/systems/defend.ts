import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import type { Player } from '../entities/player'
import { NO_INPUT } from '../input'
import { clamp, distanceToSegment, length, type Vec } from '../math'
import { goalTarget } from './aim'

/** Bacaan posisi bola mengejar posisi asli, makin cepat jika Anticipation tinggi. */
export const readBall = (player: Player, ball: Ball, dt: number) => {
  const follow = Math.min(1, dt / statsOf(player.attributes).readDelay)
  player.read.x += (ball.position.x - player.read.x) * follow
  player.read.y += (ball.position.y - player.read.y) * follow
}

/**
 * Arah dan kecepatan otomatis saat bertahan (panjang vektor = bagian dari kecepatan penuh).
 * Bayangi: jaga jarak di antara bola dan gawang sendiri. Press: datangi bola.
 */
export const defendMove = (player: Player, pressing: boolean): Vec => {
  const ownTeam = player.team === 'home' ? 'away' : 'home'
  const goal = goalTarget(ownTeam, NO_INPUT)
  const toGoal = { x: goal.x - player.read.x, y: goal.y - player.read.y }
  const size = length(toGoal) || 1
  const depth = pressing ? 0 : TUNING.defend.shadowDistance
  const dx = player.read.x + (toGoal.x / size) * depth - player.position.x
  const dy = player.read.y + (toGoal.y / size) * depth - player.position.y
  const gap = length({ x: dx, y: dy })
  if (gap === 0) return { x: 0, y: 0 }
  // melambat saat mendekati posisi bayangan agar tidak bergetar
  // press berhenti sejarak jangkauan kaki agar tidak mendorong bola ke badan lawan
  const room = pressing ? gap - TUNING.defend.pressStop : gap
  const strength = clamp(room * 2.5, 0, 1)
  return { x: (dx / gap) * strength, y: (dy / gap) * strength }
}

/**
 * Lama menempel yang dibutuhkan untuk merebut bola. Adu badan ikut menentukan:
 * penekan yang lebih berat lebih cepat merebut, pembawa yang lebih berat bertahan lebih lama.
 * Pada Strength 65 rasio massa sekitar 1, jadi rasa prototipe tidak berubah.
 */
const pressNeed = (presser: Player, carrier: Player) => {
  const p = statsOf(presser.attributes)
  const c = statsOf(carrier.attributes)
  const body = clamp(p.mass / c.mass, 0.6, 1.6)
  return (p.pressTime * c.pressResist) / body
}

/**
 * Press merebut bola dengan terus menempel selama jalur ke bola tidak terhalang badan.
 * Tidak ada jeda hukuman seperti tekel gagal. Kembalikan true jika bola direbut.
 */
export const resolvePress = (player: Player, carrier: Player, ball: Ball, dt: number) => {
  const cfg = TUNING.defend
  const gap = length({
    x: ball.position.x - player.position.x,
    y: ball.position.y - player.position.y,
  })
  const open =
    player.state === 'press' &&
    player.lock === 0 &&
    gap <= cfg.pressReach &&
    distanceToSegment(carrier.position, player.position, ball.position) >=
      TUNING.player.radius * 0.85

  if (!open) {
    player.pressTime = Math.max(0, player.pressTime - dt)
    return false
  }
  player.pressTime += dt
  // Tackling perebut melawan Dribbling pembawa bola, ditambah adu badan (Strength)
  if (player.pressTime < pressNeed(player, carrier)) return false

  player.pressTime = 0
  carrier.lock = TUNING.tackle.loseLock
  carrier.charging = false
  carrier.charge = 0
  carrier.pending = null
  const front = {
    x: player.position.x + Math.cos(player.facing) * 0.7 - ball.position.x,
    y: player.position.y + Math.sin(player.facing) * 0.7 - ball.position.y,
  }
  const size = length(front) || 1
  ball.velocity = {
    x: (front.x / size) * cfg.winSpeed,
    y: (front.y / size) * cfg.winSpeed,
  }
  return true
}

/** Kemajuan press 0..1 untuk indikator di layar. */
export const pressProgress = (player: Player, carrier: Player) => {
  const needed = pressNeed(player, carrier)
  return clamp(player.pressTime / needed, 0, 1)
}
