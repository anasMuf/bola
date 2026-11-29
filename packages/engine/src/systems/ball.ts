import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import type { MatchState } from '../entities/match'
import type { Player, Team } from '../entities/player'
import { length } from '../math'

export type BallEvent = { goal: Team | null; out: boolean }

/**
 * Gerakkan bola, lalu laporkan gol atau keluar lapangan.
 * Saat keluar, permainan dimulai lagi dari tengah (lihat `step`).
 */
export const moveBall = (ball: Ball, dt: number): BallEvent => {
  const { radius, friction } = TUNING.ball
  const { length: maxX, width: maxY, goalWidth } = TUNING.pitch

  const speed = length(ball.velocity)
  if (speed > 0) {
    const factor = Math.max(0, speed - friction * dt) / speed
    ball.velocity.x *= factor
    ball.velocity.y *= factor
  }
  ball.position.x += ball.velocity.x * dt
  ball.position.y += ball.velocity.y * dt

  // posisi y saat lintasan bola memotong garis gawang, agar tembakan menyudut dinilai tepat
  const line = ball.position.x > maxX / 2 ? maxX : 0
  const { x: vx, y: vy } = ball.velocity
  const crossY = vx === 0 ? ball.position.y : ball.position.y + (vy / vx) * (line - ball.position.x)

  if (ball.position.x > maxX || ball.position.x < 0) {
    const inMouth = Math.abs(crossY - maxY / 2) < goalWidth / 2 - radius
    if (inMouth) return { goal: ball.position.x > maxX ? 'home' : 'away', out: false }
    return { goal: null, out: true }
  }

  if (ball.position.y < 0 || ball.position.y > maxY) return { goal: null, out: true }

  return { goal: null, out: false }
}

/** Cegah bola menembus badan pemain. Kembalikan true jika bola membentur badan. */
export const collide = (player: Player, ball: Ball) => {
  const min = TUNING.player.radius + TUNING.ball.radius
  const dx = ball.position.x - player.position.x
  const dy = ball.position.y - player.position.y
  const gap = length({ x: dx, y: dy })
  if (gap >= min || gap === 0) return false

  const nx = dx / gap
  const ny = dy / gap
  ball.position.x = player.position.x + nx * min
  ball.position.y = player.position.y + ny * min

  // kecepatan relatif yang menuju badan dipantulkan
  const closing =
    (ball.velocity.x - player.velocity.x) * nx + (ball.velocity.y - player.velocity.y) * ny
  if (closing < 0) {
    const bounce = (1 + TUNING.ball.restitution * 0.5) * closing
    ball.velocity.x -= bounce * nx
    ball.velocity.y -= bounce * ny
  }
  return true
}

/** Bola terjepit di antara dua badan terlontar ke samping. */
export const popLoose = ({ players, ball, time }: MatchState) => {
  const touch = TUNING.player.radius + TUNING.ball.radius + 0.06
  if (length(ball.velocity) > 2) return
  const near = players.filter(
    (p) => length({ x: ball.position.x - p.position.x, y: ball.position.y - p.position.y }) < touch,
  )
  const [a, b] = near
  if (!a || !b) return

  const dx = b.position.x - a.position.x
  const dy = b.position.y - a.position.y
  const size = length({ x: dx, y: dy }) || 1
  const side = Math.floor(time * 7) % 2 === 0 ? 1 : -1
  ball.velocity = { x: (-dy / size) * 4 * side, y: (dx / size) * 4 * side }
}
