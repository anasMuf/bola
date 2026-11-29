import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Player } from '../entities/player'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, fromAngle, length, type Vec } from '../math'
import { goalTarget } from './aim'
import { phaseOf, releaseBall } from './possession'
import { nextNoise } from './rng'

const unit = (v: Vec): Vec => {
  const size = length(v) || 1
  return { x: v.x / size, y: v.y / size }
}

const direction = (input: Input): Vec => ({
  x: Number(input.right) - Number(input.left),
  y: Number(input.down) - Number(input.up),
})

/**
 * Sasaran operan terbaik: jalur paling terbuka, maju ke gawang, cocok dengan arah
 * tombol, dan jarak yang wajar. Vision menentukan jarak jangkauan, celah jalur yang
 * dianggap layak, dan nanti galat operannya.
 */
export const passTarget = (match: MatchState, player: Player, input: Input): Player | null => {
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
    if (distance < 1.2 || distance > stats.passRange) continue

    let lane = Number.POSITIVE_INFINITY
    for (const rival of rivals) {
      lane = Math.min(lane, distanceToSegment(rival.position, ball, mate.position))
    }
    if (lane < stats.passOptionGap) continue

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
    const score =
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
export const tryPass = (match: MatchState, player: Player, input: Input): boolean => {
  if (match.controller === null || match.players[match.controller] !== player) return false
  if (phaseOf(match, player.team) !== 'attack') return false

  const { ball } = match
  const gap = length({
    x: ball.position.x - player.position.x,
    y: ball.position.y - player.position.y,
  })
  if (gap > TUNING.pass.reach) return false

  const target = passTarget(match, player, input)
  if (!target) return false

  const stats = statsOf(player.attributes)
  const lead = TUNING.pass.lead
  const aimPoint = {
    x: target.position.x + target.velocity.x * lead,
    y: target.position.y + target.velocity.y * lead,
  }
  const toAim = { x: aimPoint.x - ball.position.x, y: aimPoint.y - ball.position.y }
  const angle = Math.atan2(toAim.y, toAim.x) + nextNoise(match) * stats.passError
  const aim = fromAngle(angle)
  const distance = length(toAim)
  const speed = clamp(
    distance * TUNING.pass.speedFactor,
    TUNING.pass.minSpeed,
    TUNING.pass.maxSpeed,
  )

  ball.velocity = { x: aim.x * speed, y: aim.y * speed }
  player.touchCooldown = TUNING.pass.cooldown
  player.charging = false
  player.charge = 0
  player.pending = null
  match.lastTouch = player.team
  releaseBall(match)
  match.passTeam = player.team
  return true
}
