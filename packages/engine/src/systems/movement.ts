import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Player } from '../entities/player'
import type { Input } from '../input'
import { clamp, length, rotateTowards } from '../math'
import { isAware } from './awareness'
import { defendMove } from './defend'
import type { Phase } from './possession'
import { fatigueFactor } from './stamina'

export const keepInside = (player: Player) => {
  const { radius } = TUNING.player
  const { length: maxX, width: maxY } = TUNING.pitch
  player.position.x = clamp(player.position.x, radius, maxX - radius)
  player.position.y = clamp(player.position.y, radius, maxY - radius)
}

export const movePlayer = (
  player: Player,
  input: Input,
  opponent: Player,
  phase: Phase,
  carrying: boolean,
  dt: number,
) => {
  const cfg = TUNING.player
  const stats = statsOf(player.attributes)
  const keys = {
    x: Number(input.right) - Number(input.left),
    y: Number(input.down) - Number(input.up),
  }
  const manual = length(keys) > 0
  const sprint = input.sprint && !player.exhausted
  // lindungi bola hanya saat menyerang, bertahan hanya saat tidak menguasai bola
  const shielding = input.shield && phase === 'attack'
  const defending = input.defend && phase !== 'attack'
  // tombol arah tetap bisa mengatur posisi secara manual
  const dir = defending && !manual ? defendMove(player, sprint) : keys
  const size = length(dir)
  const moving = size > 0

  if (shielding) player.state = 'shield'
  else if (defending) player.state = sprint ? 'press' : 'shadow'
  else if (!moving) player.state = 'idle'
  else player.state = sprint ? 'sprint' : 'run'

  const topSpeed = {
    idle: 0,
    run: cfg.runSpeed * stats.runFactor,
    sprint: cfg.sprintSpeed * stats.sprintFactor,
    shield: cfg.shieldSpeed,
    shadow: stats.shadowSpeed,
    press: cfg.sprintSpeed * stats.sprintFactor,
  }[player.state]
  const speed = topSpeed * fatigueFactor(player) * (carrying ? stats.carryFactor : 1)
  const scale = defending && !manual ? size : 1
  const target = moving
    ? { x: (dir.x / size) * speed * scale, y: (dir.y / size) * speed * scale }
    : { x: 0, y: 0 }

  // dekati kecepatan target dengan batas akselerasi
  const delta = { x: target.x - player.velocity.x, y: target.y - player.velocity.y }
  const gap = length(delta)
  const ratio = gap > 0 ? Math.min(1, (stats.acceleration * dt) / gap) : 0
  player.velocity.x += delta.x * ratio
  player.velocity.y += delta.y * ratio

  const away = {
    x: player.position.x - opponent.position.x,
    y: player.position.y - opponent.position.y,
  }
  // badan hanya mengikuti lawan yang sudah disadari
  const near = player.state === 'shield' && length(away) < TUNING.shield.range
  player.tracking = near && (player.tracking || isAware(player, opponent.position))
  if (player.tracking) {
    // lindungi bola: badan membelakangi lawan
    const facing = Math.atan2(away.y, away.x)
    player.facing = rotateTowards(player.facing, facing, stats.shieldTurnRate * dt)
  } else if (defending) {
    // badan selalu menghadap bola
    const facing = Math.atan2(player.read.y - player.position.y, player.read.x - player.position.x)
    player.facing = rotateTowards(player.facing, facing, stats.shieldTurnRate * dt)
  } else if (moving) {
    player.facing = rotateTowards(player.facing, Math.atan2(dir.y, dir.x), stats.turnRate * dt)
  }

  player.position.x += player.velocity.x * dt
  player.position.y += player.velocity.y * dt
  keepInside(player)
}
