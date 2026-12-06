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

const mid = TUNING.pitch.width / 2
const far = TUNING.pitch.length - 12 // 12 m dari garis gawang

/** Tembak dari posisi tertentu, kembalikan posisi y bola saat gol (null jika tidak gol). */
const shootFrom = (y: number, facing: number, keys: Partial<Input>) => {
  let state = soloMatch()
  state.players[0].position = { x: far, y }
  state.players[0].facing = facing
  state.players[0].charge = 0.8
  state.players[0].charging = true
  state.ball.position = { x: far + Math.cos(facing) * 0.7, y: y + Math.sin(facing) * 0.7 }
  state = step(state, [{ ...none, ...keys }, none, none, none], 1 / 60)
  for (let i = 0; i < 90; i++) {
    state = step(state, [none, none, none, none], 1 / 60)
    if (state.score.home === 1) return state.ball.position.y
  }
  return null
}

describe.each([
  ['atas', mid - 3],
  ['tengah', mid],
  ['bawah', mid + 3],
])('tembakan dari posisi %s', (_, y) => {
  it.each([0, Math.PI / 2, -Math.PI / 2, Math.PI])(
    'mengarah ke gawang, arah hadap %s',
    (facing) => {
      // menembak sambil menyamping sedikit kurang akurat (sudut badan), tetapi tetap ke gawang
      expect(Math.abs((shootFrom(y, facing, {}) ?? Number.POSITIVE_INFINITY) - mid)).toBeLessThan(1)
    },
  )

  it('tombol atas dan bawah memilih sisi gawang', () => {
    const top = shootFrom(y, 0, { up: true, right: true })
    const bottom = shootFrom(y, 0, { down: true, right: true })
    expect(top).not.toBeNull()
    expect(bottom).not.toBeNull()
    expect(top as number).toBeLessThan(mid - 0.2)
    expect(bottom as number).toBeGreaterThan(mid + 0.2)
  })
})

describe('membelakangi gawang', () => {
  const release = (facing: number) => {
    const state = soloMatch()
    state.players[0].position = { x: far, y: mid }
    state.players[0].facing = facing
    state.players[0].charge = 0.8
    state.players[0].charging = true
    state.possession = 'home'
    state.ball.position = { x: far + Math.cos(facing) * 0.7, y: mid }
    return step(state, [none, none, none, none], 1 / 60)
  }

  it('berbalik dulu sebelum bola ditendang', () => {
    const state = release(Math.PI)
    expect(state.players[0].pending).not.toBeNull()
    expect(state.ball.velocity.x).toBeLessThan(3)
  })

  it('menghadap gawang lawan langsung menendang', () => {
    const state = release(0)
    expect(state.players[0].pending).toBeNull()
    expect(state.ball.velocity.x).toBeGreaterThan(8)
  })
})
