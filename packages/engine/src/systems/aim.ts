import { TUNING } from '../config/tuning'
import type { Team } from '../entities/player'
import type { Input } from '../input'
import { clamp, lerp, type Vec } from '../math'
import { mouthsOf } from './goals'

/**
 * Titik sasaran tim (biru ke gawang besar di kanan, merah ke gawang kecil di garis tengah).
 * Atas = sisi tiang atas, bawah = sisi tiang bawah, selain itu = tengah gawang.
 * Untuk merah, gawang kecil yang dipilih: atas/bawah mengikuti tombol, selain itu yang terdekat
 * dari `from`; tanpa `from` hasilnya titik tengah garis tengah (cukup untuk arah dan kedalaman).
 */
export const goalTarget = (team: Team, input: Input, from?: Vec): Vec => {
  const { radius } = TUNING.ball
  const mouths = mouthsOf(team)
  const [first] = mouths
  if (!first) return { x: 0, y: TUNING.pitch.width / 2 }
  let mouth = first
  if (mouths.length > 1) {
    if (!from) return { x: first.x, y: TUNING.pitch.width / 2 }
    const sorted = [...mouths].sort((a, b) => a.low - b.low)
    const top = sorted[0] ?? first
    const bottom = sorted[sorted.length - 1] ?? first
    const middle = (a: { low: number; high: number }) => (a.low + a.high) / 2
    mouth = input.up
      ? top
      : input.down
        ? bottom
        : Math.abs(middle(top) - from.y) <= Math.abs(middle(bottom) - from.y)
          ? top
          : bottom
  }
  const side = Number(input.down) - Number(input.up)
  const offset = (mouth.high - mouth.low) / 2 - radius - TUNING.shot.postMargin
  return { x: mouth.x, y: (mouth.low + mouth.high) / 2 + side * offset }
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
