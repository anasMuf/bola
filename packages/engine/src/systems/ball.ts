import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import type { MatchState } from '../entities/match'
import type { Player, Team } from '../entities/player'
import { length, type Vec } from '../math'

export type BallEvent = { goal: Team | null; out: boolean }

/** Empat tiang gawang: dua di tiap garis gawang, di tepi mulut gawang. */
const posts = (): Vec[] => {
  const { length: maxX, width: maxY, goalWidth } = TUNING.pitch
  return [0, maxX].flatMap((x) => [
    { x, y: maxY / 2 - goalWidth / 2 },
    { x, y: maxY / 2 + goalWidth / 2 },
  ])
}

/**
 * Bola yang menyentuh tiang gawang memantul (sisa kecepatan sebesar `restitution`).
 * Lintasan satu langkah diperiksa penuh agar bola cepat tidak menembus tiang.
 */
const bounceOffPosts = (ball: Ball, from: Vec, dt: number) => {
  const reach = TUNING.ball.radius + TUNING.pitch.postRadius
  const move = { x: ball.position.x - from.x, y: ball.position.y - from.y }
  const span = move.x * move.x + move.y * move.y
  for (const post of posts()) {
    // saat pertama bola menyentuh tiang: |dari + gerak * t - tiang| = jangkauan, t di [0, 1]
    const rel = { x: from.x - post.x, y: from.y - post.y }
    const c = rel.x * rel.x + rel.y * rel.y - reach * reach
    const b = 2 * (rel.x * move.x + rel.y * move.y)
    let t = 0
    if (c >= 0) {
      const disc = b * b - 4 * span * c
      if (span === 0 || disc < 0) continue
      t = (-b - Math.sqrt(disc)) / (2 * span)
      if (t < 0 || t > 1) continue
    }
    const hit = { x: rel.x + move.x * t, y: rel.y + move.y * t }
    const size = length(hit)
    const speed = length(ball.velocity)
    // bola tepat di pusat tiang dilempar mundur sepanjang geraknya
    const normal =
      size > 0
        ? { x: hit.x / size, y: hit.y / size }
        : { x: -ball.velocity.x / (speed || 1), y: -ball.velocity.y / (speed || 1) }
    const closing = ball.velocity.x * normal.x + ball.velocity.y * normal.y
    if (closing < 0) {
      const bounce = (1 + TUNING.ball.restitution) * closing
      ball.velocity.x -= bounce * normal.x
      ball.velocity.y -= bounce * normal.y
    }
    // sisa langkah dijalani setelah memantul
    const rest = 1 - t
    ball.position.x = post.x + hit.x + ball.velocity.x * (rest * dt)
    ball.position.y = post.y + hit.y + ball.velocity.y * (rest * dt)
  }
}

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
  const from = { x: ball.position.x, y: ball.position.y }
  ball.position.x += ball.velocity.x * dt
  ball.position.y += ball.velocity.y * dt
  bounceOffPosts(ball, from, dt)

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
