import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import { isBusy, type Player, type Team } from '../entities/player'
import type { Input } from '../input'
import { distanceToSegment, fromAngle, length, type Vec } from '../math'
import { keepInside } from './movement'
import { spendTackle } from './stamina'

const angleTo = (player: Player, point: Vec) => {
  const wanted = Math.atan2(point.y - player.position.y, point.x - player.position.x)
  const diff = wanted - player.facing
  return Math.atan2(Math.sin(diff), Math.cos(diff))
}

const lunge = (player: Player) => {
  spendTackle(player)
  player.state = 'tackle'
  player.timer = TUNING.tackle.duration
}

/** Tekel berorientasi ke bola: badan diputar dulu jika perlu, baru menerjang. */
export const startTackle = (player: Player, input: Input, ball: Ball) => {
  const pressed = input.tackle && !player.tackleHeld
  player.tackleHeld = input.tackle
  if (!pressed || isBusy(player) || player.pending) return

  player.charging = false
  player.charge = 0

  const cfg = TUNING.tackle
  const gap = length({
    x: ball.position.x - player.position.x,
    y: ball.position.y - player.position.y,
  })
  const degrees = (Math.abs(angleTo(player, ball.position)) * 180) / Math.PI
  // bola jauh: terjang sesuai arah badan
  if (gap > cfg.aimRange) return lunge(player)
  if (degrees <= cfg.instantAngle) {
    player.facing += angleTo(player, ball.position)
    return lunge(player)
  }
  player.state = 'aim'
  player.timer = ((cfg.maxTurnTime * degrees) / 180) * statsOf(player.attributes).turnTimeScale
}

/** Gerak selama memutar badan, menerjang, atau jeda. */
export const moveBusy = (player: Player, ball: Ball, dt: number) => {
  if (player.state === 'tackle') {
    const aim = fromAngle(player.facing)
    player.velocity = { x: aim.x * TUNING.tackle.speed, y: aim.y * TUNING.tackle.speed }
  } else {
    const damping = Math.exp(-10 * dt)
    player.velocity.x *= damping
    player.velocity.y *= damping
  }
  if (player.state === 'aim') {
    // ikuti bola yang masih bergerak selama memutar
    player.facing += angleTo(player, ball.position) * Math.min(1, dt / player.timer)
  }
  player.position.x += player.velocity.x * dt
  player.position.y += player.velocity.y * dt
  keepInside(player)

  player.timer -= dt
  if (player.timer > 0) return
  if (player.state === 'aim') lunge(player)
  else if (player.state === 'tackle') {
    // terjangan habis tanpa menyentuh bola
    player.state = 'stunned'
    player.timer = statsOf(player.attributes).missStun
  } else {
    player.state = 'idle'
  }
}

/** Tekel berhasil jika kaki mencapai bola tanpa terhalang badan lawan. */
const reachesBall = (player: Player, opponent: Player, ball: Ball) => {
  if (player.state !== 'tackle') return false
  const cfg = TUNING.tackle
  const aim = fromAngle(player.facing)
  const foot = {
    x: player.position.x + aim.x * cfg.footDistance,
    y: player.position.y + aim.y * cfg.footDistance,
  }
  const reach = statsOf(player.attributes).footRadius + TUNING.ball.radius
  if (length({ x: ball.position.x - foot.x, y: ball.position.y - foot.y }) > reach) return false

  return (
    distanceToSegment(opponent.position, player.position, ball.position) >=
    TUNING.player.radius * 0.85
  )
}

const win = (player: Player, opponent: Player, ball: Ball) => {
  const cfg = TUNING.tackle
  const aim = fromAngle(player.facing)
  ball.velocity = { x: aim.x * cfg.knockSpeed, y: aim.y * cfg.knockSpeed }
  player.state = 'stunned'
  player.timer = cfg.recovery
  opponent.lock = cfg.loseLock
  opponent.charging = false
  opponent.charge = 0
  opponent.pending = null
}

/**
 * Kedua tekel dinilai bersamaan. Kembalikan tim yang menyentuh bola,
 * atau null jika tidak ada yang tersentuh.
 */
export const resolveTackles = (a: Player, b: Player, ball: Ball): Team | null => {
  const hitA = reachesBall(a, b, ball)
  const hitB = reachesBall(b, a, ball)
  if (hitA && hitB) {
    ball.velocity = { x: 0, y: 0 }
    for (const player of [a, b]) {
      player.state = 'stunned'
      player.timer = TUNING.tackle.recovery
    }
    return null
  }
  if (hitA) {
    win(a, b, ball)
    return a.team
  }
  if (hitB) {
    win(b, a, ball)
    return b.team
  }
  return null
}
