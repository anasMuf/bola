import { TUNING } from '../config/tuning'
import type { Team } from '../entities/player'
import type { Input } from '../input'
import { clamp, lerp, type Vec } from '../math'

/**
 * Titik sasaran di gawang lawan (home ke kanan, away ke kiri).
 * Atas = sisi tiang atas, bawah = sisi tiang bawah, selain itu = tengah.
 * Dekat atau jauhnya tiang otomatis mengikuti posisi pemain.
 */
export const goalTarget = (team: Team, input: Input): Vec => {
  const { length, width, goalWidth } = TUNING.pitch
  const { radius } = TUNING.ball
  const side = Number(input.down) - Number(input.up)
  const offset = goalWidth / 2 - radius - TUNING.shot.postMargin
  return { x: team === 'home' ? length : 0, y: width / 2 + side * offset }
}

/** Selisih sudut terpendek dari arah hadap ke sasaran, dalam radian. */
export const aimOffset = (facing: number, from: Vec, target: Vec) => {
  const wanted = Math.atan2(target.y - from.y, target.x - from.x)
  return Math.atan2(Math.sin(wanted - facing), Math.cos(wanted - facing))
}

/** Makin besar sudut badan: jeda berbalik makin lama dan tembakan makin lemah. */
export const shotCost = (offset: number) => {
  const { instantAngle, maxTurnTime, anglePenalty } = TUNING.shot
  const degrees = (Math.abs(offset) * 180) / Math.PI
  return {
    delay: maxTurnTime * clamp((degrees - instantAngle) / (180 - instantAngle), 0, 1),
    power: lerp(1, 1 - anglePenalty, degrees / 180),
  }
}
