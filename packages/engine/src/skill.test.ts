import { describe, expect, it } from 'vitest'
import { createMatch, NO_INPUT, step } from './index'
import { trySkill } from './systems/skill'

const SKILL = { ...NO_INPUT, skill: true }

/** Home 0 membawa bola, lawan (away 0) menekan dari depan. */
const setup = (flair: number) => {
  const state = createMatch()
  state.players[0].position = { x: 8, y: 6 }
  state.players[0].attributes.flair = flair
  state.players[1].position = { x: 2, y: 2 }
  state.players[2].position = { x: 9.2, y: 6 }
  state.players[3].position = { x: 18, y: 11 }
  state.ball.position = { x: 8.7, y: 6 }
  state.possession = 'home'
  state.controller = 0
  state.seed = 1000003 // undian tipuan lolos (tidak gagal) untuk Flair tinggi
  return state
}

describe('tipuan (Flair)', () => {
  it('Flair tinggi bergeser menjauh dari lawan dan bola ikut terbawa', () => {
    const state = setup(99)
    const before = { ...state.players[0].position }
    expect(trySkill(state, state.players[0], state.players[2], NO_INPUT)).toBe(true)
    const moved = Math.hypot(
      state.players[0].position.x - before.x,
      state.players[0].position.y - before.y,
    )
    expect(moved).toBeGreaterThan(0.6)
    expect(state.players[0].skillTime).toBeGreaterThan(0.35)
    expect(state.ball.position.x - state.players[0].position.x).toBeCloseTo(0.7, 5)
  })

  it('selama tipuan, terjangan lawan tidak bisa merebut bola', () => {
    const state = setup(99)
    state.players[0].skillTime = 0.5
    state.players[2].state = 'tackle'
    state.players[2].facing = Math.PI
    state.players[2].timer = 0.2
    state.players[2].position = { x: 9.4, y: 6 }
    const next = step(state, [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(next.controller).toBe(0)
  })

  it('tipuan hanya sekali per tekan dan punya jeda', () => {
    const state = setup(99)
    let current = step(state, [SKILL, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(current.players[0].skillCooldown).toBeGreaterThan(1)
    const first = current.players[0].skillTime
    current = step(current, [SKILL, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(current.players[0].skillTime).toBeLessThan(first)
  })

  it('Flair rendah lebih sering gagal dan bola terlepas dari kaki', () => {
    const botched = (flair: number) => {
      let count = 0
      for (let seed = 1; seed <= 200; seed++) {
        const state = setup(flair)
        state.seed = seed * 7919
        trySkill(state, state.players[0], state.players[2], NO_INPUT)
        if (state.controller === null) count++
      }
      return count
    }
    expect(botched(1)).toBeGreaterThan(botched(99) + 40)
  })
})
