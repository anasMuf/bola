import { describe, expect, it } from 'vitest'
import { createMatch, type Input, type MatchState, NO_INPUT, phaseOf, step } from './index'

const run = (state: MatchState, home: Partial<Input>, frames: number) => {
  let next = state
  for (let i = 0; i < frames; i++)
    next = step(next, [{ ...NO_INPUT, ...home }, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
  return next
}

/** Biru memegang bola, merah jauh. */
const holding = () => {
  const state = createMatch()
  state.players[1].position = { x: 0.5, y: 1 }
  state.players[2].position = { x: 45, y: 1 }
  state.players[3].position = { x: 45, y: 67 }
  state.ball.position = {
    x: state.players[0].position.x + 0.7,
    y: state.players[0].position.y,
  }
  return run(state, {}, 2)
}

describe('kondisi bola', () => {
  it('awal pertandingan bola lepas, lalu menyerang dan bertahan', () => {
    expect(phaseOf(createMatch(), 'home')).toBe('loose')
    const state = holding()
    expect(phaseOf(state, 'home')).toBe('attack')
    expect(phaseOf(state, 'away')).toBe('defend')
  })

  it('tetap menyerang sesaat saat bola di luar jangkauan, lalu lepas', () => {
    const state = holding()
    state.ball.position.x = state.players[0].position.x + 1.9
    expect(phaseOf(run(state, {}, 12), 'home')).toBe('attack')
    expect(phaseOf(run(state, {}, 45), 'home')).toBe('loose')
  })

  it('tembakan membuat bola langsung lepas', () => {
    const state = run(run(holding(), { shoot: true }, 10), {}, 1)
    expect(state.possession).toBeNull()
  })

  it('tekel dan bayangi diabaikan saat menyerang', () => {
    expect(run(holding(), { tackle: true }, 2).players[0].state).toBe('idle')
    expect(run(holding(), { defend: true }, 2).players[0].state).toBe('idle')
  })

  it('tembak dan lindungi bola diabaikan saat tidak menguasai bola', () => {
    const next = run(createMatch(), { shoot: true, shield: true }, 10)
    expect(next.players[0].charging).toBe(false)
    expect(next.players[0].state).toBe('idle')
  })

  it('Anticipation tinggi lebih cepat membaca gerak bola', () => {
    const lag = (value: number) => {
      const state = createMatch()
      state.players[0].attributes.anticipation = value
      state.players[0].read = { x: 10, y: 6 }
      state.ball.position = { x: 10, y: 9 }
      return 9 - run(state, {}, 6).players[0].read.y
    }
    expect(lag(30)).toBeGreaterThan(lag(90) + 0.5)
  })

  it('Agility tinggi lebih cepat saat membayangi', () => {
    // tombol atas: gerak manual sambil menghadap bola
    const y = (value: number) => {
      const state = createMatch()
      state.players[0].attributes.agility = value
      return run(state, { defend: true, up: true }, 60).players[0].position.y
    }
    expect(y(30)).toBeGreaterThan(y(90) + 0.2)
  })
})
