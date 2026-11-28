import { describe, expect, it } from 'vitest'
import { createMatch, type Input, type MatchState, step, TUNING } from './index'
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
}

const run = (state: MatchState, input: Partial<Input>, seconds: number) => {
  let next = state
  for (let i = 0; i < Math.round(seconds * 60); i++)
    next = step(next, [{ ...none, ...input }, none], 1 / 60)
  return next
}

const gap = (s: MatchState) =>
  Math.hypot(
    s.ball.position.x - s.players[0].position.x,
    s.ball.position.y - s.players[0].position.y,
  )

describe('step', () => {
  it('tidak mengubah state lama', () => {
    const state = createMatch()
    step(state, [{ ...none, right: true }, none], 1 / 60)
    expect(state).toEqual(createMatch())
  })

  it('sprint lebih cepat dari lari', () => {
    const start = soloMatch()
    start.ball.position = { x: 1, y: 11 }
    const jog = run(start, { right: true }, 1)
    const sprint = run(start, { right: true, sprint: true }, 1)
    expect(sprint.players[0].position.x).toBeGreaterThan(jog.players[0].position.x + 1)
  })

  it.each([false, true])('dribbling menjaga bola tetap dekat (sprint=%s)', (sprint) => {
    let state = soloMatch()
    state.players[0].position.x = 2
    state.ball.position.x = 2.8
    let worst = 0
    for (let i = 0; i < 120; i++) {
      state = step(state, [{ ...none, right: true, sprint }, none], 1 / 60)
      worst = Math.max(worst, gap(state))
    }
    expect(state.ball.position.x).toBeGreaterThan(6)
    expect(worst).toBeLessThan(1.6)
  })

  it('lindungi bola tetap dekat saat bergerak', () => {
    const state = soloMatch()
    state.ball.position.x = state.players[0].position.x + 0.7
    const next = run(state, { shield: true, up: true }, 1.5)
    expect(gap(next)).toBeLessThan(TUNING.dribble.shield.reach)
  })

  it('tembakan lurus menjadi gol lalu kickoff ulang', () => {
    const state = soloMatch()
    state.players[0].position.x = 14
    state.ball.position.x = 14.7
    const scored = run(run(state, { shoot: true }, 0.7), {}, 0.8)
    expect(scored.score.home).toBe(1)
    expect(run(scored, {}, 2).ball.position.x).toBe(TUNING.pitch.length / 2)
  })

  it('bola memantul jika meleset dari gawang', () => {
    const state = soloMatch()
    state.ball = { position: { x: 19, y: 2 }, velocity: { x: 10, y: 0 } }
    const next = run(state, {}, 0.5)
    expect(next.score.home).toBe(0)
    expect(next.ball.velocity.x).toBeLessThan(0)
  })
})
