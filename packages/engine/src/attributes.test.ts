import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import {
  type AttributeKey,
  type Attributes,
  createAiMemory,
  createAttributes,
  createMatch,
  type Input,
  isAware,
  type MatchState,
  NO_INPUT,
  step,
  think,
} from './index'

const MID = TUNING.pitch.width / 2

const DT = 1 / 60

const withHome = (key: AttributeKey, value: number) => {
  const state = createMatch([
    [{ ...createAttributes(), [key]: value }, createAttributes()],
    [createAttributes(), createAttributes()],
  ])
  state.players[1].position = { x: 0.5, y: MID + 5 }
  state.players[2].position = { x: 0.5, y: MID - 5 }
  state.players[3].position = { x: 1, y: MID + 5 }
  return state
}

const run = (state: MatchState, home: Partial<Input>, frames: number) => {
  let next = state
  for (let i = 0; i < frames; i++) {
    next = step(next, [{ ...NO_INPUT, ...home }, NO_INPUT, NO_INPUT, NO_INPUT], DT)
  }
  return next
}

describe('atribut', () => {
  it('Acceleration: ledakan awal lebih jauh', () => {
    const at = (v: number) =>
      run(withHome('acceleration', v), { right: true, sprint: true }, 15).players[0].position.x
    expect(at(80) - at(50)).toBeGreaterThan(0.05)
  })

  it('Dribbling: bola lebih dekat ke kaki', () => {
    const gap = (v: number) => {
      const start = withHome('dribbling', v)
      start.ball.position.x = start.players[0].position.x + 0.7
      const s = run(start, { right: true }, 60)
      return s.ball.position.x - s.players[0].position.x
    }
    expect(gap(50) - gap(80)).toBeGreaterThan(0.08)
  })

  it('Strength: mendorong lawan lebih jauh', () => {
    const pushed = (v: number) => {
      const start = withHome('strength', v)
      start.players[0].position = { x: 9, y: MID }
      start.players[2].position = { x: 10, y: MID }
      start.ball.position = { x: 1, y: MID - 5 }
      return run(start, { right: true }, 60).players[2].position.x
    }
    expect(pushed(80) - pushed(50)).toBeGreaterThan(0.2)
  })

  it('Shooting: rata-rata melenceng lebih kecil', () => {
    const miss = (v: number) => {
      let total = 0
      for (let seed = 1; seed <= 40; seed++) {
        const start = withHome('shooting', v)
        start.seed = seed * 7919
        start.players[0].position = { x: 12, y: MID }
        start.players[2].position = { x: 1, y: MID - 5 }
        start.ball.position = { x: 12.7, y: MID }
        start.players[0].charging = true
        start.possession = 'home'
        const { velocity } = run(start, {}, 1).ball
        total += Math.abs(Math.atan2(velocity.y, velocity.x))
      }
      return total / 40
    }
    expect(miss(50)).toBeGreaterThan(miss(80) * 1.8)
  })

  it('First touch: bola kencang memantul pada nilai rendah', () => {
    const receive = (v: number) => {
      const start = withHome('firstTouch', v)
      start.ball = { position: { x: 7.1, y: MID }, velocity: { x: -16, y: 0 } }
      const next = run(start, {}, 1)
      return next.controller !== null ? (next.players[next.controller]?.team ?? null) : null
    }
    expect(receive(40)).toBeNull()
    expect(receive(90)).toBe('home')
  })

  const REACH = 2.9
  it('Tackling: kaki menjangkau lebih jauh', () => {
    const reached = (v: number) => {
      const start = withHome('tackling', v)
      start.ball.position = { x: start.players[0].position.x + REACH, y: MID }
      return run(start, { tackle: true }, 15).ball.velocity.x > 1
    }
    expect([reached(20), reached(95)]).toEqual([false, true])
  })

  it('Awareness: lawan di titik buta tidak disadari', () => {
    const [home] = createMatch().players
    expect(isAware(home, { x: home.position.x + 3, y: home.position.y })).toBe(true)
    expect(isAware(home, { x: home.position.x - 3, y: home.position.y })).toBe(false)
    expect(isAware(home, { x: home.position.x - 0.9, y: home.position.y })).toBe(true)
  })

  it('AI atribut 80 mengungguli AI atribut 50, di sisi mana pun', () => {
    const goals = { strong: 0, weak: 0 }
    for (let seed = 1; seed <= 12; seed++) {
      const strongHome = seed % 2 === 0
      const strong = createAttributes(80)
      const weak = createAttributes(50)
      const strongLine: [Attributes, Attributes] = [strong, strong]
      const weakLine: [Attributes, Attributes] = [weak, weak]
      let state = createMatch(
        strongHome ? [strongLine, weakLine] : [weakLine, strongLine],
        seed * 7919,
      )
      state.ball.position.y = 3 + (seed % 7)
      let memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
      for (let i = 0; i < 60 * 60; i++) {
        const results = state.players.map((_, index) =>
          think(state, index, memories[index] ?? createAiMemory(), DT),
        )
        const [r0, r1, r2, r3] = results
        if (!r0 || !r1 || !r2 || !r3) break
        memories = [r0.memory, r1.memory, r2.memory, r3.memory]
        state = step(state, [r0.input, r1.input, r2.input, r3.input], DT)
      }
      goals.strong += strongHome ? state.score.home : state.score.away
      goals.weak += strongHome ? state.score.away : state.score.home
    }
    expect(goals.strong).toBeGreaterThan(goals.weak * 1.2)
  })
})
