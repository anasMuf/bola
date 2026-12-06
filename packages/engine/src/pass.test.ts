import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import { createMatch, NO_INPUT, step } from './index'
import { chooseController } from './systems/action'
import { laneClearance, passTarget, tryPass } from './systems/pass'

const MID = TUNING.pitch.width / 2

/** Home 0 memegang bola, rekan di depan, lawan jauh. */
const setup = () => {
  const state = createMatch()
  state.players[0].position = { x: 8, y: MID }
  state.players[1].position = { x: 12, y: MID + 1 }
  state.players[2].position = { x: 18, y: MID - 5 }
  state.players[3].position = { x: 18, y: MID + 5 }
  state.ball.position = { x: 8.7, y: MID }
  state.possession = 'home'
  state.controller = 0
  return state
}

describe('operan', () => {
  it('melepas bola ke rekan lalu diterima', () => {
    let state = setup()
    state = step(state, [{ ...NO_INPUT, pass: true }, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(state.possession).toBeNull()
    expect(state.controller).toBeNull()
    expect(state.lastTouch).toBe('home')
    expect(state.ball.velocity.x).toBeGreaterThan(0)

    for (let i = 0; i < 120; i++)
      state = step(state, [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(state.controller).not.toBeNull()
    expect(state.controller !== null ? (state.players[state.controller]?.slot ?? -1) : -1).toBe(1)
  })

  it('arah tombol membiaskan pilihan rekan', () => {
    const state = setup()
    state.players[1].position = { x: 12, y: MID - 3 }
    state.players[2] = { ...state.players[2], team: 'home', position: { x: 12, y: MID + 3 } }
    const up = passTarget(state, state.players[0], { ...NO_INPUT, up: true })
    const down = passTarget(state, state.players[0], { ...NO_INPUT, down: true })
    expect(up).toBe(state.players[1])
    expect(down).toBe(state.players[2])
  })

  it('Passing rendah membuat operan lebih melenceng', () => {
    const error = (passing: number) => {
      let total = 0
      for (let seed = 1; seed <= 40; seed++) {
        const state = setup()
        state.seed = seed * 7919
        state.players[0].attributes.passing = passing
        const target = state.players[1].position
        const ball = state.ball.position
        const expected = Math.atan2(target.y - ball.y, target.x - ball.x)
        tryPass(state, state.players[0], { ...NO_INPUT, up: true })
        const got = Math.atan2(state.ball.velocity.y, state.ball.velocity.x)
        total += Math.abs(Math.atan2(Math.sin(got - expected), Math.cos(got - expected)))
      }
      return total / 40
    }
    expect(error(40)).toBeGreaterThan(error(90) * 1.5)
  })

  it('Passing tinggi mengirim bola lebih cepat', () => {
    const speed = (passing: number) => {
      const state = setup()
      state.players[0].attributes.passing = passing
      tryPass(state, state.players[0], NO_INPUT)
      return Math.hypot(state.ball.velocity.x, state.ball.velocity.y)
    }
    expect(speed(90)).toBeGreaterThan(speed(40) * 1.1)
  })

  it('Vision tidak mengubah arah dan kecepatan operan', () => {
    const velocity = (vision: number) => {
      const state = setup()
      state.players[0].attributes.vision = vision
      tryPass(state, state.players[0], NO_INPUT)
      return state.ball.velocity
    }
    expect(velocity(40)).toEqual(velocity(90))
  })

  it('Vision tinggi menolak jalur yang akan dipotong lawan yang bergerak', () => {
    const target = (vision: number) => {
      const state = setup()
      state.players[0].attributes.vision = vision
      state.players[1].position = { x: 13, y: MID }
      // lawan masih di luar jalur, tetapi sedang berlari memotongnya
      state.players[2].position = { x: 11, y: MID + 2.2 }
      state.players[2].velocity = { x: 0, y: -7 }
      return passTarget(state, state.players[0], NO_INPUT)
    }
    expect(target(1)).not.toBeNull()
    expect(target(99)).toBeNull()
  })

  it('lawan yang diam di jalur selalu dihitung', () => {
    const rival = setup().players[2]
    rival.position = { x: 10, y: MID + 0.2 }
    for (const foresight of [0, 1]) {
      expect(laneClearance({ x: 8, y: MID }, { x: 13, y: MID }, rival, foresight)).toBeCloseTo(0.2)
    }
  })

  it('operan meluncur yang melenceng 1 m tidak bisa diambil rekan', () => {
    const receiver = (offset: number) => {
      const state = setup()
      state.controller = null
      state.possession = null
      state.passTeam = 'home'
      state.ball.position = { x: 12, y: MID + 1 - offset }
      return chooseController(state)?.slot ?? null
    }
    expect(receiver(1)).toBeNull()
    expect(receiver(0.5)).toBe(1)
  })

  it('tidak mengoper saat tidak menguasai bola', () => {
    const state = setup()
    state.controller = 2
    expect(tryPass(state, state.players[0], { ...NO_INPUT, pass: true })).toBe(false)
  })
})

describe('operan kapan saja', () => {
  it('operan tetap dilepas walau jalurnya dijaga lawan; AI tidak memilihnya', () => {
    const state = createMatch()
    state.players[0].position = { x: 6, y: MID }
    state.players[1].position = { x: 11, y: MID }
    state.players[2].position = { x: 8.5, y: MID }
    state.players[3].position = { x: 16, y: MID + 5 }
    state.ball.position = { x: 6.7, y: MID }
    state.possession = 'home'
    state.controller = 0
    expect(passTarget(state, state.players[0], NO_INPUT)).toBeNull()
    expect(passTarget(state, state.players[0], NO_INPUT, false)).toBe(state.players[1])
    const next = step(state, [{ ...NO_INPUT, pass: true }, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    expect(next.passTeam).toBe('home')
    expect(next.ball.velocity.x).toBeGreaterThan(5)
  })
})
