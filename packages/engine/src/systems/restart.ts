import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import { length } from '../math'
import { keepInside } from './movement'

/** Selama menunggu restart, tim yang tidak berhak ditahan di luar lingkaran sekitar bola. */
export const keepDistance = ({ players, ball, restartTeam }: MatchState) => {
  if (!restartTeam) return
  const { distance } = TUNING.restart
  for (const player of players) {
    if (player.team === restartTeam) continue
    const dx = player.position.x - ball.position.x
    const dy = player.position.y - ball.position.y
    const gap = length({ x: dx, y: dy })
    if (gap >= distance) continue
    // tepat di atas bola: mundur ke arah gawang sendiri
    const nx = gap > 0 ? dx / gap : player.team === 'home' ? -1 : 1
    const ny = gap > 0 ? dy / gap : 0
    player.position.x = ball.position.x + nx * distance
    player.position.y = ball.position.y + ny * distance
    const inward = player.velocity.x * nx + player.velocity.y * ny
    if (inward < 0) {
      player.velocity.x -= inward * nx
      player.velocity.y -= inward * ny
    }
    keepInside(player)
  }
}
