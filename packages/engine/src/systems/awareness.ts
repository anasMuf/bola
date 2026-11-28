import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Player } from '../entities/player'
import { clamp, length, type Vec } from '../math'

/** 0 = tidak ditekan, 1 = lawan menempel. */
export const pressureOn = (player: Player, opponent: Vec) => {
  const gap = length({ x: opponent.x - player.position.x, y: opponent.y - player.position.y })
  const { range, contact } = TUNING.awareness
  return clamp((range - gap) / (range - contact), 0, 1)
}

/** Jangkauan dan sudut pandang. Keduanya menyempit saat ditekan, tergantung Composure. */
export const awarenessOf = (player: Player, opponent: Vec) => {
  const stats = statsOf(player.attributes)
  const keep = 1 - pressureOn(player, opponent) * stats.pressureShrink
  return {
    radius: stats.awarenessRadius * keep,
    angle: ((TUNING.awareness.fieldOfView * Math.PI) / 180) * keep,
  }
}

export const isAware = (player: Player, opponent: Vec) => {
  const dx = opponent.x - player.position.x
  const dy = opponent.y - player.position.y
  const gap = length({ x: dx, y: dy })
  if (gap <= TUNING.awareness.contact) return true // terasa lewat kontak badan

  const { radius, angle } = awarenessOf(player, opponent)
  const diff = Math.atan2(dy, dx) - player.facing
  return gap <= radius && Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) <= angle / 2
}
