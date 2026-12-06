import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Ball } from '../entities/ball'
import type { MatchState } from '../entities/match'
import type { PendingShot, Player } from '../entities/player'
import type { EventLog } from '../events'
import type { Input } from '../input'
import { fromAngle, length, lerp, rotateTowards } from '../math'
import { aimOffset, goalTarget, shotCost } from './aim'
import { pressureOn } from './awareness'
import { carryAlong, fatiguePower, kickSpread, stancePower } from './kick'
import { releaseBall } from './possession'
import { nextNoise } from './rng'
import { fatigueError } from './stamina'

const distance = (player: Player, ball: Ball) =>
  length({ x: ball.position.x - player.position.x, y: ball.position.y - player.position.y })

const kick = (
  match: MatchState,
  player: Player,
  opponent: Player,
  shot: PendingShot,
  log?: EventLog,
) => {
  const { ball } = match
  if (distance(player, ball) > TUNING.shot.reach) return
  const stats = statsOf(player.attributes)
  const pressure = pressureOn(player, opponent.position)
  // galat memakai sudut badan saat menendang: berbalik dulu sudah mengurangi akibatnya
  const stance = Math.abs(aimOffset(player.facing, ball.position, shot.target)) / Math.PI
  // Shooting menentukan melencengnya; tekanan (Composure), sudut badan, berlari (Agility),
  // dan tenaga besar menambahnya
  const spread =
    kickSpread(player, 'tembak', stats.shotError, pressure, stance, shot.charge) *
    fatigueError(player)
  const ideal = Math.atan2(shot.target.y - ball.position.y, shot.target.x - ball.position.x)
  const angle = ideal + nextNoise(match) * spread
  const aim = fromAngle(angle)
  const from = { ...ball.position }
  // tenaga dari kaki, ditambah gerak pemain searah tendangan
  const speed = Math.max(0, shot.speed + carryAlong(player, aim))
  ball.velocity = { x: aim.x * speed, y: aim.y * speed }
  log?.push({
    type: 'tembak',
    by: match.players.indexOf(player),
    from,
    velocity: { ...ball.velocity },
    ideal,
    actual: angle,
    pressure,
    speed,
    charge: shot.charge,
    stance,
  })
  player.touchCooldown = 0.35
  match.lastTouch = player.team
  releaseBall(match)
}

/** Tahan untuk mengisi tenaga, lepas untuk menembak. Jika perlu, berbalik dulu. */
export const shoot = (
  match: MatchState,
  player: Player,
  opponent: Player,
  input: Input,
  dt: number,
  log?: EventLog,
) => {
  const cfg = TUNING.shot
  const { pending } = player
  if (pending) {
    player.state = 'turn'
    const offset = aimOffset(player.facing, player.position, pending.target)
    player.facing += offset * Math.min(1, dt / pending.timeLeft)
    pending.timeLeft -= dt
    if (pending.timeLeft > 0) return
    kick(match, player, opponent, pending, log)
    player.pending = null
    return
  }
  if (input.shoot) {
    player.charging = true
    player.charge = Math.min(1, player.charge + dt / cfg.chargeTime)
    return
  }
  if (!player.charging) return

  if (distance(player, match.ball) <= cfg.reach) {
    // arah tombol dibaca saat tombol tembak dilepas
    const target = goalTarget(player.team, input, player.position)
    const offset = aimOffset(player.facing, match.ball.position, target)
    const { delay } = shotCost(offset)
    const stance = Math.abs(offset) / Math.PI
    const stats = statsOf(player.attributes)
    // tenaga: muatan, sudut badan, kekuatan kaki (Strength, Shooting), dan lelah
    const speed =
      lerp(cfg.minSpeed, cfg.maxSpeed, player.charge) *
      stancePower('tembak', stance) *
      stats.shotPower *
      fatiguePower(player)
    const timeLeft = delay * stats.turnTimeScale
    const shot = { target, speed, timeLeft, charge: player.charge, stance }
    if (timeLeft > 0) player.pending = shot
    else kick(match, player, opponent, shot, log)
  }
  player.charging = false
  player.charge = 0
}

const controlConfig = (state: Player['state']) => {
  if (state === 'aim' || state === 'tackle' || state === 'stunned') return null
  const plain = state === 'idle' || state === 'shadow' || state === 'press'
  return TUNING.dribble[plain ? 'run' : state]
}

/**
 * Dari pemain yang menjangkau bola, yang paling dekat (setelah bonus) menguasainya.
 * Jika imbang, bola dianggap lepas agar tidak ada tim yang diuntungkan urutan.
 * Rekan satu tim tidak merebut bola dari pembawa yang masih menjangkaunya.
 */
export const chooseController = (match: MatchState): Player | null => {
  const { players, ball, controller, possession, restartTeam, passTeam } = match
  const ranked = players
    .flatMap((player, index) => {
      // saat restart, hanya tim yang berhak yang boleh memegang bola
      if (restartTeam && player.team !== restartTeam) return []
      const cfg = controlConfig(player.state)
      if (!cfg || player.lock > 0 || player.touchCooldown > 0) return []
      // saat bertahan, bola lawan hanya bisa diambil lewat press
      const defending = player.state === 'shadow' || player.state === 'press'
      if (defending && possession && possession !== player.team) return []
      // operan yang meluncur hanya bisa diambil yang benar-benar di jalurnya, kawan maupun lawan
      const reach = passTeam === null ? cfg.reach : Math.min(cfg.reach, TUNING.pass.flightReach)
      const gap = distance(player, ball)
      if (gap > reach) return []
      const score =
        gap -
        (player.state === 'shield' ? TUNING.shield.controlBonus : 0) -
        (index === controller ? TUNING.controlBonus : 0)
      return [{ player, index, score }]
    })
    .sort((a, b) => a.score - b.score)

  const carrier = ranked.find((entry) => entry.index === controller)
  const contenders = carrier
    ? ranked.filter((entry) => entry === carrier || entry.player.team !== carrier.player.team)
    : ranked
  const [first, second] = contenders
  if (!first || (second && second.score - first.score < 0.01)) return null
  return first.player
}

/**
 * Pemain menggiring bola ke posisi ideal di depan arah hadap.
 * Saat berbelok, bola diputar mengitari badan, bukan ditarik menembusnya.
 */
export const dribble = (player: Player, ball: Ball, dt: number) => {
  const cfg = controlConfig(player.state)
  if (!cfg) return

  if (player.state === 'idle') {
    // menahan bola
    const damping = Math.exp(-12 * dt)
    ball.velocity.x *= damping
    ball.velocity.y *= damping
    return
  }

  const angle = Math.atan2(ball.position.y - player.position.y, ball.position.x - player.position.x)
  const aim = fromAngle(rotateTowards(angle, player.facing, cfg.swing))
  const stats = statsOf(player.attributes)
  const reachTo = cfg.distance * stats.dribbleDistance
  const grip = cfg.grip * stats.dribbleGrip
  ball.velocity = {
    x: player.velocity.x + (player.position.x + aim.x * reachTo - ball.position.x) * grip,
    y: player.velocity.y + (player.position.y + aim.y * reachTo - ball.position.y) * grip,
  }
}
