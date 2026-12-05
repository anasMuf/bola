import { describe, expect, it } from 'vitest'
import { type Input, step, TUNING } from './index'
import { soloMatch } from './test-utils'

const none: Input = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  shoot: false,
  tackle: false,
  shield: false,
  defend: false,
  pass: false,
  through: false,
  skill: false,
}
type Keys = Partial<Input>

const turns: [string, Keys, Keys][] = [
  ['90 derajat', { right: true }, { up: true }],
  ['diagonal', { right: true }, { right: true, down: true }],
  ['balik arah', { right: true }, { left: true }],
  ['zig-zag', { up: true, right: true }, { down: true, right: true }],
]

describe.each([false, true])('belok sambil membawa bola (sprint=%s)', (sprint) => {
  it.each(turns)('%s', (_, first, second) => {
    let state = soloMatch()
    state.players[0].position = { x: 8, y: 6 }
    state.ball.position = { x: 8.7, y: 6 }
    let worst = 0
    const run = (keys: Keys, frames: number) => {
      for (let i = 0; i < frames; i++) {
        state = step(state, [{ ...none, ...keys, sprint }, none, none, none], 1 / 60)
        const {
          players: [player],
          ball,
        } = state
        worst = Math.max(
          worst,
          Math.hypot(ball.position.x - player.position.x, ball.position.y - player.position.y),
        )
      }
    }
    run(first, 45)
    run(second, 45)
    expect(worst).toBeLessThan(sprint ? TUNING.dribble.sprint.reach : TUNING.dribble.run.reach)
  })
})
