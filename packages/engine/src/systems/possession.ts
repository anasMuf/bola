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
  match.passTeam = null
}

/** Penguasaan bertahan sebentar walau bola sedikit di luar jangkauan, misalnya saat sprint. */
export const updatePossession = (match: MatchState, dt: number) => {
  if (match.controller !== null) {
    const player = match.players[match.controller]
    if (player) {
      match.possession = player.team
      match.looseTime = 0
    }
    return
  }
  if (!match.possession) return
  // pemain tim penguasa yang paling dekat dengan bola dianggap pemegang terakhir
  const holders = match.players.filter((player) => player.team === match.possession)
  let holder = holders[0]
  for (const player of holders) {
    if (!holder) {
      holder = player
      continue
    }
    const a = length({
      x: match.ball.position.x - player.position.x,
      y: match.ball.position.y - player.position.y,
    })
    const b = length({
      x: match.ball.position.x - holder.position.x,
      y: match.ball.position.y - holder.position.y,
    })
    if (a < b) holder = player
  }
  if (!holder) return releaseBall(match)
  match.looseTime += dt
  const gap = length({
    x: match.ball.position.x - holder.position.x,
    y: match.ball.position.y - holder.position.y,
  })
  const { grace, maxGap } = TUNING.possession
  if (match.looseTime > grace || gap > maxGap) releaseBall(match)
}
