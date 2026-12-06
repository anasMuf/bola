import { describe, expect, it } from 'vitest'
import { TUNING } from '../config/tuning'
import { createMatch, type MatchState, NO_INPUT, step } from '../index'
import { type AiMemory, createAiMemory, think } from './brain'

const DT = 1 / 60

/** Home 0 membawa bola menghadap kanan; home 1 rekan tanpa bola; dua lawan di depannya. */
const attacking = () => {
  const state = createMatch()
  state.possession = 'home'
  state.controller = 0
  state.players[0].position = { x: 7, y: 6 }
  state.players[0].facing = 0
  state.ball.position = { x: 7.7, y: 6 }
  state.players[1].position = { x: 8, y: 9.5 }
  state.players[2].position = { x: 12, y: 5 }
  state.players[3].position = { x: 12, y: 8 }
  return state
}

const planOf = (state: MatchState, memory: AiMemory = createAiMemory()) =>
  think(state, 1, memory, DT).memory.plan

const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y)

describe('rekan tanpa bola', () => {
  it('lari ke belakang garis saat pembawa bebas dan menghadap depan', () => {
    const { input, memory } = think(attacking(), 1, createAiMemory(), DT)
    expect(memory.plan?.intent).toBe('lari')
    expect(memory.plan?.spot.x).toBeGreaterThan(12)
    expect(input.sprint).toBe(true)
  })

  it('menunggu tanpa sprint saat pembawa membelakangi gawang lawan', () => {
    const state = attacking()
    state.players[0].facing = Math.PI
    state.ball.position = { x: 6.3, y: 6 }
    const { input, memory } = think(state, 1, createAiMemory(), DT)
    expect(memory.plan?.intent).toBe('tunggu')
    expect(input.sprint).toBe(false)
  })

  it('datang mendekat saat pembawa ditekan', () => {
    const state = attacking()
    state.players[2].position = { x: 8.8, y: 6 }
    const plan = planOf(state)
    expect(plan?.intent).toBe('datang')
    const distance = gap(plan?.spot ?? state.ball.position, state.ball.position)
    expect(distance).toBeGreaterThanOrEqual(TUNING.ai.support.range.datang.near)
    expect(distance).toBeLessThanOrEqual(TUNING.ai.support.range.datang.far)
  })

  it('menipu dulu saat dijaga dekat, lalu berbalik meminta bola', () => {
    const state = attacking()
    state.players[0].facing = Math.PI
    state.ball.position = { x: 6.3, y: 6 }
    // rekan dijaga dekat, tetapi pembawa sendiri tidak ditekan
    state.players[1].position = { x: 12, y: 10 }
    state.players[3].position = { x: 12.6, y: 10.4 }
    const first = think(state, 1, createAiMemory(), DT).memory
    expect(first.plan?.intent).toBe('tipu')
    // menjauh dari penjaga
    expect(
      gap(first.plan?.spot ?? state.players[3].position, state.players[3].position),
    ).toBeGreaterThan(gap(state.players[1].position, state.players[3].position) + 0.5)
    const expired = { ...first, wait: 0, plan: first.plan && { ...first.plan, time: 0 } }
    expect(planOf(state, expired)?.intent).toBe('datang')
  })

  it('memegang rencana sampai waktunya habis', () => {
    const state = attacking()
    const first = think(state, 1, createAiMemory(), DT).memory
    state.players[1].position = { x: 10, y: 8 }
    expect(planOf(state, { ...first, wait: 0 })?.spot).toEqual(first.plan?.spot)
  })

  it('segera mengganti rencana saat pembawa mendadak ditekan', () => {
    const state = attacking()
    const first = think(state, 1, createAiMemory(), DT).memory
    state.players[2].position = { x: 8.8, y: 6 }
    expect(planOf(state, { ...first, wait: 0 })?.intent).toBe('datang')
  })

  it('sampai di ruang yang jalur operannya terbuka', () => {
    let state = attacking()
    state.players[0].facing = Math.PI
    state.ball.position = { x: 6.3, y: 6 }
    let memory = createAiMemory()
    for (let i = 0; i < 180; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
      state.ball = { position: { x: 6.3, y: 6 }, velocity: { x: 0, y: 0 } }
      state.possession = 'home'
      state.controller = 0
    }
    const me = state.players[1].position
    const spot = memory.plan?.spot ?? { x: 0, y: 0 }
    expect(gap(me, spot)).toBeLessThan(1)
    for (const rival of [state.players[2], state.players[3]]) {
      expect(gap(rival.position, me)).toBeGreaterThan(1.5)
    }
  })
})

describe('menumpuk dengan pembawa bola', () => {
  it('menjauh saat pembawa bola mendekat', () => {
    const state = attacking()
    state.players[0].position = { x: 7, y: 7 }
    state.players[0].velocity = { x: 0, y: 3 }
    state.ball.position = { x: 7.7, y: 7 }
    state.players[1].position = { x: 8.2, y: 9 }
    const plan = planOf(state)
    const ahead = { x: 7, y: 7 + 3 * TUNING.ai.support.lookAhead }
    expect(gap(plan?.spot ?? ahead, ahead)).toBeGreaterThan(TUNING.ai.support.crowdGap)
  })

  it('mengganti rencana yang tujuannya jadi dekat pembawa', () => {
    const state = attacking()
    const first = think(state, 1, createAiMemory(), DT).memory
    const spot = first.plan?.spot ?? { x: 0, y: 0 }
    state.players[0].position = { x: spot.x - 1, y: spot.y }
    state.ball.position = { x: spot.x - 0.3, y: spot.y }
    const next = planOf(state, { ...first, wait: 0 })
    expect(gap(next?.spot ?? spot, state.players[0].position)).toBeGreaterThan(2)
  })
})
