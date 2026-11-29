import type { MatchState } from '../entities/match'

/**
 * Angka acak -1..1 yang bisa diulang (Park-Miller).
 * Satu-satunya sumber acak di engine; jangan memakai `Math.random`.
 */
export const nextNoise = (match: MatchState) => {
  match.seed = (match.seed * 48271) % 2147483647
  return (match.seed / 2147483647) * 2 - 1
}
