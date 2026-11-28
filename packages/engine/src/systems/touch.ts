import { statsOf } from '../config/stats'
import type { Ball } from '../entities/ball'
import type { Player } from '../entities/player'
import { length } from '../math'

/** Saat baru menerima bola yang terlalu kencang, bola memantul lepas. Kembalikan true jika gagal. */
export const heavyTouch = (player: Player, ball: Ball) => {
  const stats = statsOf(player.attributes)
  const relative = {
    x: ball.velocity.x - player.velocity.x,
    y: ball.velocity.y - player.velocity.y,
  }
  if (length(relative) <= stats.touchLimit) return false

  ball.velocity = {
    x: player.velocity.x - relative.x * stats.touchBounce * 0.5,
    y: player.velocity.y - relative.y * stats.touchBounce * 0.5,
  }
  player.lock = stats.touchLock
  return true
}
