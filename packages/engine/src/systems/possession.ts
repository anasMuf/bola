import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Team } from '../entities/player'
import { length } from '../math'

export type Phase = 'attack' | 'defend' | 'loose'

export const phaseOf = ({ possession }: MatchState, team: Team): Phase => {
  if (!possession) return 'loose'
  return possession === team ? 'attack' : 'defend'
}

/** Bola langsung dianggap lepas (ditendang, ditekel, atau direbut). */
export const releaseBall = (match: MatchState) => {
  match.controller = null
  match.possession = null
  match.looseTime = 0
}

/** Penguasaan bertahan sebentar walau bola sedikit di luar jangkauan, misalnya saat sprint. */
export const updatePossession = (match: MatchState, dt: number) => {
  if (match.controller) {
    match.possession = match.controller
    match.looseTime = 0
    return
  }
  const holder = match.players.find((p) => p.team === match.possession)
  if (!holder) return
  match.looseTime += dt
  const gap = length({
    x: match.ball.position.x - holder.position.x,
    y: match.ball.position.y - holder.position.y,
  })
  const { grace, maxGap } = TUNING.possession
  if (match.looseTime > grace || gap > maxGap) releaseBall(match)
}
