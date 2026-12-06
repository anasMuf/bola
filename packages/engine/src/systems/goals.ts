import { TUNING } from '../config/tuning'
import type { Team } from '../entities/player'
import type { Vec } from '../math'

/** Mulut gawang pada garis `x`: bola masuk jika melintas dengan y di antara `low` dan `high`. */
export type Mouth = { x: number; low: number; high: number }

/**
 * Sasaran sebuah tim.
 * - Biru: satu gawang besar di ujung lapangan.
 * - Merah: dua gawang kecil di garis tengah.
 */
export const mouthsOf = (team: Team): Mouth[] => {
  const { length, width, goalWidth, miniGoalWidth, miniGoalSpots } = TUNING.pitch
  if (team === 'home') {
    return [{ x: length, low: width / 2 - goalWidth / 2, high: width / 2 + goalWidth / 2 }]
  }
  return miniGoalSpots.map((spot) => ({
    x: 0,
    low: width * spot - miniGoalWidth / 2,
    high: width * spot + miniGoalWidth / 2,
  }))
}

/** Semua tiang dari kedua sisi. */
export const allPosts = (): Vec[] =>
  (['home', 'away'] as const).flatMap((team) =>
    mouthsOf(team).flatMap((mouth) => [
      { x: mouth.x, y: mouth.low },
      { x: mouth.x, y: mouth.high },
    ]),
  )

/** Titik tengah gawang yang dijaga tim ini (untuk menghitung arah dan kedalaman bertahan). */
export const defendedCentre = (team: Team): Vec => {
  const { width, length } = TUNING.pitch
  return team === 'home' ? { x: 0, y: width / 2 } : { x: length, y: width / 2 }
}
