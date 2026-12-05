import { describe, expect, it } from 'vitest'
import {
  createAttributes,
  createMatch,
  type Input,
  type MatchState,
  NO_INPUT,
  pressProgress,
  step,
} from './index'

const run = (state: MatchState, home: Partial<Input>, seconds: number) => {
  let next = state
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    next = step(next, [{ ...NO_INPUT, ...home }, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
  }
  return next
}

/** Biru di kiri, bola dan lawan disingkirkan. */
const runner = (change: { speed?: number; stamina?: number } = {}) => {
  const state = createMatch([
    [{ ...createAttributes(), ...change }, createAttributes()],
    [createAttributes(), createAttributes()],
  ])
  state.players[0].position = { x: 1, y: 3 }
  state.players[1].position = { x: 19, y: 11 }
  state.players[2].position = { x: 0.5, y: 11 }
  state.players[3].position = { x: 0.5, y: 1 }
  state.ball.position = { x: 19, y: 1 }
  return state
}

const sprint = { right: true, sprint: true }

describe('top speed', () => {
  it('Speed tinggi menempuh jarak lebih jauh', () => {
    const x = (speed: number) => run(runner({ speed }), sprint, 2).players[0].position.x
    expect(x(90) - x(40)).toBeGreaterThan(1)
  })
})

describe('stamina', () => {
  it('sprint menguras, diam memulihkan', () => {
    const tired = run(runner(), sprint, 2)
    expect(tired.players[0].energy).toBeLessThan(0.9)
    expect(run(tired, {}, 1).players[0].energy).toBeGreaterThan(tired.players[0].energy)
  })

  it('Stamina tinggi lebih hemat', () => {
    const left = (stamina: number) => run(runner({ stamina }), sprint, 3).players[0].energy
    expect(left(90) - left(30)).toBeGreaterThan(0.15)
  })

  it('tenaga habis: tidak bisa sprint sampai pulih', () => {
    const start = runner()
    start.players[0].energy = 0.01
    const empty = run(start, sprint, 0.5)
    expect(empty.players[0].exhausted).toBe(true)
    expect(empty.players[0].state).toBe('run')
    const rested = run(empty, {}, 3)
    expect(run(rested, sprint, 0.1).players[0].state).toBe('sprint')
  })

  it('tenaga menipis memperlambat lari', () => {
    const x = (energy: number) => {
      const state = runner()
      state.players[0].energy = energy
      return run(state, { right: true }, 1).players[0].position.x
    }
    expect(x(1)).toBeGreaterThan(x(0.02) + 0.2)
  })

  it('tekel memakai tenaga', () => {
    expect(run(runner(), { tackle: true }, 0.1).players[0].energy).toBeLessThan(0.95)
  })

  it('tenaga tidak langsung penuh setelah gol', () => {
    const state = runner()
    state.players[0].energy = 0.2
    state.pause = 0.01
    const next = run(state, {}, 1 / 60)
    expect(next.players[0].energy).toBeCloseTo(0.45)
  })
})

describe('indikator press', () => {
  it('bernilai 0 sampai 1', () => {
    const state = createMatch()
    const a = state.players[0]
    const b = state.players[2]
    expect(pressProgress(a, b)).toBe(0)
    expect(pressProgress({ ...a, pressTime: 9 }, b)).toBe(1)
  })
})

describe('lelah menurunkan ketepatan', () => {
  it('galat operan dan jeda gagal tekel membesar saat tenaga habis', async () => {
    const { fatigueError, fatigueStun } = await import('./systems/stamina')
    const player = createMatch().players[0]
    player.energy = 1
    expect(fatigueError(player)).toBe(1)
    expect(fatigueStun(player)).toBe(1)
    player.energy = 0
    expect(fatigueError(player)).toBeCloseTo(1.6, 5)
    expect(fatigueStun(player)).toBeCloseTo(1.6, 5)
  })
})
