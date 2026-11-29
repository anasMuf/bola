import { createAttributes } from './entities/attributes'
import { createMatch } from './entities/match'

/** Satu pemain dengan rekan dan lawan disingkirkan ke sudut. Shooting dan Composure 99. */
export const soloMatch = () => {
  const sharp = { ...createAttributes(), shooting: 99, composure: 99 }
  const state = createMatch([
    [sharp, createAttributes()],
    [createAttributes(), createAttributes()],
  ])
  state.players[1].position = { x: 0.5, y: 1 } // rekan home
  state.players[2].position = { x: 0.5, y: 11 } // away 0
  state.players[3].position = { x: 1, y: 1 } // away 1
  state.possession = 'home'
  return state
}
