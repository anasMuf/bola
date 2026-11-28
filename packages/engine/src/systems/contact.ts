import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Player } from '../entities/player'
import { length } from '../math'
import { keepInside } from './movement'

const mass = (player: Player) =>
  statsOf(player.attributes).mass * (player.state === 'shield' ? TUNING.shield.mass : 1)

/** Adu badan: yang lebih ringan terdorong lebih jauh. */
export const separate = (a: Player, b: Player) => {
  const min = TUNING.player.radius * 2
  const dx = b.position.x - a.position.x
  const dy = b.position.y - a.position.y
  const gap = length({ x: dx, y: dy })
  if (gap >= min) return

  const nx = gap > 0 ? dx / gap : 1
  const ny = gap > 0 ? dy / gap : 0
  const overlap = min - gap
  const total = mass(a) + mass(b)
  const shareA = mass(b) / total
  const shareB = mass(a) / total
  a.position.x -= nx * overlap * shareA
  a.position.y -= ny * overlap * shareA
  b.position.x += nx * overlap * shareB
  b.position.y += ny * overlap * shareB

  const closing = (a.velocity.x - b.velocity.x) * nx + (a.velocity.y - b.velocity.y) * ny
  if (closing > 0) {
    a.velocity.x -= nx * closing * shareA
    a.velocity.y -= ny * closing * shareA
    b.velocity.x += nx * closing * shareB
    b.velocity.y += ny * closing * shareB
  }
  keepInside(a)
  keepInside(b)
}
