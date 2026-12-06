import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import { createMatch, NO_INPUT, step } from './index'
import { aimPoint, passTarget, tryPass } from './systems/pass'

const MID = TUNING.pitch.width / 2

const THROUGH = { ...NO_INPUT, through: true }

/** Home 0 memegang bola; rekannya berlari ke gawang lawan di antara dua bek. */
const setup = (vision = 99) => {
  const state = createMatch()
  state.players[0].position = { x: 6, y: MID }
  state.players[0].attributes.vision = vision
  state.players[0].attributes.passing = 99
  state.players[1].position = { x: 9, y: MID }
  state.players[1].velocity = { x: 4, y: 0 }
  state.players[2].position = { x: 12, y: MID - 1.5 }
  state.players[3].position = { x: 12, y: MID + 1.5 }
  state.ball.position = { x: 6.7, y: MID }
  state.possession = 'home'
  state.controller = 0
  return state
}

describe('through ball', () => {
  it('Vision tinggi membidik ruang di depan penerima yang berlari', () => {
    const state = setup()
    const aim = aimPoint(state.players[1], state.players[0], true)
    expect(aim.x - state.players[1].position.x).toBeGreaterThan(2.5)
  })

  it('Vision rendah hanya membidik dekat kaki penerima', () => {
    const state = setup(1)
    const aim = aimPoint(state.players[1], state.players[0], true)
    expect(aim.x - state.players[1].position.x).toBeLessThan(1.4)
  })

  it('tanpa tombol through ball, operan tetap ke kaki penerima', () => {
    const state = setup()
    const aim = aimPoint(state.players[1], state.players[0])
    expect(aim.x - state.players[1].position.x).toBeLessThan(1.4)
  })

  it('penerima diam dioper ke kakinya', () => {
    const state = setup()
    state.players[1].velocity = { x: 0, y: 0 }
    const aim = aimPoint(state.players[1], state.players[0], true)
    expect(Math.hypot(aim.x - 9, aim.y - MID)).toBeLessThan(0.1)
  })

  it('operan menembus dua bek sampai ke penerima yang berlari', () => {
    let state = setup()
    expect(passTarget(state, state.players[0], THROUGH)).toBe(state.players[1])
    expect(tryPass(state, state.players[0], THROUGH)).toBe(true)
    const runner = (s: typeof state) => ({ ...NO_INPUT, right: s.players[1].velocity.x > 0 })
    for (let i = 0; i < 120 && state.controller === null; i++)
      state = step(state, [NO_INPUT, runner(state), NO_INPUT, NO_INPUT], 1 / 60)
    expect(state.controller).toBe(1)
  })

  it('pelari di luar sudut pandang tidak terlihat oleh Vision rendah, tetapi oleh Vision tinggi', () => {
    for (const [vision, seen] of [
      [1, false],
      [99, true],
    ] as const) {
      const state = setup(vision)
      // pengoper menghadap ke samping; rekan berlari 90 derajat dari arah pandangnya
      state.players[0].facing = Math.PI / 2
      state.players[2].position = { x: 16, y: MID - 5 }
      state.players[3].position = { x: 16, y: MID + 5 }
      expect(passTarget(state, state.players[0], THROUGH) !== null).toBe(seen)
    }
  })

  it('operan biasa ke kaki tidak dibatasi sudut pandang', () => {
    const state = setup(1)
    state.players[0].facing = Math.PI / 2
    state.players[2].position = { x: 16, y: MID - 5 }
    state.players[3].position = { x: 16, y: MID + 5 }
    expect(passTarget(state, state.players[0], NO_INPUT)).not.toBeNull()
  })
})
