import { createAttributes } from './entities/attributes'
import { createMatch } from './entities/match'

/** Satu pemain dengan lawan disingkirkan ke sudut. Shooting dan Composure 99 agar tembakan akurat. */
export const soloMatch = () => {
  const sharp = { ...createAttributes(), shooting: 99, composure: 99 }
  const state = createMatch([sharp, sharp])
  state.players[1].position = { x: 0.5, y: 0.5 }
  state.possession = 'home'
  return state
}
