import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import { isBusy, type Player, type Team } from '../entities/player'
import type { Input } from '../input'
import { distanceToSegment, fromAngle, length, type Vec } from '../math'
import { keepInside } from './movement'
import { fatigueStun, spendTackle } from './stamina'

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
    player.timer = statsOf(player.attributes).missStun * fatigueStun(player)
  } else {
    player.state = 'idle'
  }
}

/** Tekel berhasil jika kaki mencapai bola tanpa terhalang badan lawan mana pun. */
const reachesBall = (player: Player, players: readonly Player[], ball: Ball) => {
  if (player.state !== 'tackle') return false
  const cfg = TUNING.tackle
  const aim = fromAngle(player.facing)
  const foot = {
    x: player.position.x + aim.x * cfg.footDistance,
    y: player.position.y + aim.y * cfg.footDistance,
  }
  const reach = statsOf(player.attributes).footRadius + TUNING.ball.radius
  if (length({ x: ball.position.x - foot.x, y: ball.position.y - foot.y }) > reach) return false

  return players.every(
    (rival) =>
      rival.team === player.team ||
      distanceToSegment(rival.position, player.position, ball.position) >=
        TUNING.player.radius * 0.85,
  )
}

const gapTo = (player: Player, ball: Ball) =>
  length({ x: ball.position.x - player.position.x, y: ball.position.y - player.position.y })

const recover = (player: Player) => {
  player.state = 'stunned'
  player.timer = TUNING.tackle.recovery
}

/** Pemenang menyapu bola. Pembawa dan lawan di sekitar bola kehilangan kontrol sesaat. */
const win = (winner: Player, players: readonly Player[], ball: Ball, carrier: Player | null) => {
  const cfg = TUNING.tackle
  // korban ditentukan sebelum kecepatan bola diubah
  const victims = players.filter(
    (rival) =>
      rival.team !== winner.team &&
      (rival === carrier || gapTo(rival, ball) <= TUNING.dribble.run.reach),
  )
  const aim = fromAngle(winner.facing)
  ball.velocity = { x: aim.x * cfg.knockSpeed, y: aim.y * cfg.knockSpeed }
  recover(winner)
  for (const victim of victims) {
    victim.lock = cfg.loseLock
    victim.charging = false
    victim.charge = 0
    victim.pending = null
  }
}

/**
 * Semua tekel dinilai bersamaan agar urutan pemain tidak berpengaruh.
 * `team` null berarti kedua tim menyentuh bola sekaligus.
 * Kembalikan null jika bola tidak tersentuh.
 */
export const resolveTackles = (
  players: readonly Player[],
  ball: Ball,
  carrier: Player | null,
  allowedTeam: Team | null = null,
): { team: Team | null; winner: Player | null } | null => {
  const hits = players.filter(
    (player) => (!allowedTeam || player.team === allowedTeam) && reachesBall(player, players, ball),
  )
  const [first, ...rest] = hits.sort((a, b) => gapTo(a, ball) - gapTo(b, ball))
  if (!first) return null
  if (rest.some((player) => player.team !== first.team)) {
    ball.velocity = { x: 0, y: 0 }
    for (const player of hits) recover(player)
    return { team: null, winner: null }
  }
  win(first, players, ball, carrier)
  return { team: first.team, winner: first }
}
