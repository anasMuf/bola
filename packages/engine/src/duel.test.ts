import { describe, expect, it } from 'vitest'
import { createMatch, type Input, type MatchState, NO_INPUT, step, TUNING } from './index'

const run = (state: MatchState, home: Partial<Input>, away: Partial<Input>, frames: number) => {
  let next = state
  for (let i = 0; i < frames; i++) {
    next = step(
      next,
      [{ ...NO_INPUT, ...home }, NO_INPUT, { ...NO_INPUT, ...away }, NO_INPUT],
      1 / 60,
    )
  }
  return next
}

const controllerTeam = (state: MatchState) =>
  state.controller !== null ? (state.players[state.controller]?.team ?? null) : null

const MID = TUNING.pitch.width / 2
const GOAL_Y = TUNING.pitch.width * TUNING.pitch.miniGoalSpots[0] // gawang kecil atas

/** Home di kiri, bola di depan away yang ada di kanan. */
const faceOff = () => {
  const state = createMatch()
  state.players[0].position = { x: 8, y: MID }
  state.players[2].position = { x: 10.2, y: MID }
  state.players[1].position = { x: 1, y: MID - 10 }
  state.players[3].position = { x: 1, y: MID + 10 }
  state.ball.position = { x: 9.45, y: MID }
  return state
}

const spacing = ({ players }: MatchState) =>
  Math.hypot(
    players[0].position.x - players[2].position.x,
    players[0].position.y - players[2].position.y,
  )

describe('duel', () => {
  it('tekel dari depan merebut bola yang tidak dilindungi', () => {
    const hit = run(faceOff(), { tackle: true }, {}, 5)
    expect(hit.players[2].lock).toBeGreaterThan(0)
    expect(controllerTeam(run(hit, {}, {}, 30))).toBe('home')
  })

  it.each([Math.PI, Math.PI / 2, -Math.PI / 2])(
    'tekel memutar badan ke bola dari arah hadap %s',
    (facing) => {
      const state = faceOff()
      state.players[0].facing = facing
      const started = run(state, { tackle: true }, {}, 1)
      expect(started.players[0].state).toBe('aim')
      const hit = run(started, {}, {}, 20)
      expect(Math.cos(hit.players[0].facing)).toBeGreaterThan(0.95)
      expect(controllerTeam(run(hit, {}, {}, 30))).toBe('home')
    },
  )

  it('bola jauh: tekel mengikuti arah badan', () => {
    const state = createMatch()
    state.players[0].facing = Math.PI / 2
    const next = run(state, { tackle: true }, {}, 1)
    expect(next.players[0].state).toBe('tackle')
    expect(next.players[0].facing).toBeCloseTo(Math.PI / 2)
  })

  it('tekel gagal membuat jeda', () => {
    const state = createMatch()
    const next = run(state, { tackle: true }, {}, 20)
    expect(next.players[0].state).toBe('stunned')
    expect(run(next, {}, {}, 60).players[0].state).toBe('idle')
  })

  it('menahan tombol tekel hanya menerjang sekali', () => {
    expect(run(createMatch(), { tackle: true }, {}, 120).players[0].state).toBe('idle')
  })

  it('lindungi bola membelakangi lawan dan menahan tekel', () => {
    const guarded = run(faceOff(), {}, { shield: true }, 60)
    const home = guarded.players[0]
    const away = guarded.players[2]
    expect(Math.cos(away.facing)).toBeGreaterThan(0.9)
    expect(guarded.ball.position.x).toBeGreaterThan(away.position.x)
    expect(home.position.x).toBeLessThan(away.position.x)

    const next = run(guarded, { tackle: true }, { shield: true }, 15)
    expect(next.players[2].lock).toBe(0)
    expect(controllerTeam(next)).toBe('away')
  })

  it('badan tidak saling menembus', () => {
    const state = createMatch()
    state.ball.position = { x: 1, y: MID - 10 }
    const next = run(state, { right: true }, { left: true }, 180)
    expect(spacing(next)).toBeGreaterThanOrEqual(TUNING.player.radius * 2 - 0.01)
  })

  it('pemain yang melindungi bola lebih sulit didorong', () => {
    const push = (shield: boolean) => {
      const state = faceOff()
      state.ball.position = { x: 1, y: MID - 10 }
      let next = state
      for (let i = 0; i < 90; i++) {
        next.possession = 'away' // lindungi bola hanya berlaku saat menguasai bola
        next = run(next, { right: true }, { shield }, 1)
      }
      return next.players[2].position.x
    }
    expect(push(true)).toBeLessThan(push(false) - 0.3)
  })

  it('away mencetak gol ke gawang kecil di garis tengah', () => {
    const state = createMatch()
    state.players[0].position = { x: 10, y: MID + 20 }
    state.players[2].position = { x: 5, y: GOAL_Y }
    state.players[1].position = { x: 1, y: MID - 10 }
    state.players[3].position = { x: 1, y: MID + 10 }
    state.ball.position = { x: 4.3, y: GOAL_Y }
    const next = run(run(state, {}, { shoot: true }, 42), {}, {}, 60)
    expect(next.score.away).toBe(1)
  })
})

describe('bertahan', () => {
  const gapToBall = (s: MatchState) =>
    Math.hypot(
      s.ball.position.x - s.players[0].position.x,
      s.ball.position.y - s.players[0].position.y,
    )

  it('bayangi: menjaga jarak di sisi gawang sendiri, menghadap bola, tanpa merebut', () => {
    const start = faceOff()
    start.players[0].position = { x: 6, y: MID - 3 }
    const next = run(start, { defend: true }, {}, 180)
    const [home] = next.players
    expect(home.state).toBe('shadow')
    expect(gapToBall(next)).toBeCloseTo(TUNING.defend.shadowDistance, 0)
    expect(home.position.x).toBeLessThan(next.ball.position.x)
    expect(Math.cos(home.facing)).toBeGreaterThan(0.9)
    expect(controllerTeam(next)).toBe('away')
  })

  it('press: merebut bola tanpa tekel dan tanpa jeda', () => {
    let state = run(faceOff(), {}, {}, 2)
    let won = false
    for (let i = 0; i < 90; i++) {
      state = run(state, { defend: true, sprint: true }, {}, 1)
      expect(state.players[0].state).not.toBe('stunned')
      won ||= controllerTeam(state) === 'home'
    }
    expect(won).toBe(true)
  })

  it('press tidak tembus lawan yang melindungi bola', () => {
    const guarded = run(faceOff(), {}, { shield: true }, 60)
    const next = run(guarded, { defend: true, sprint: true }, { shield: true }, 45)
    expect(controllerTeam(next)).toBe('away')
  })

  it('press lebih cepat berhasil dengan Tackling tinggi', () => {
    const frames = (tackling: number) => {
      let state = faceOff()
      state.players[0].attributes.tackling = tackling
      state = run(state, {}, {}, 2)
      for (let i = 1; i < 200; i++) {
        state = run(state, { defend: true, sprint: true }, {}, 1)
        if (state.players[2].lock > 0) return i
      }
      return 200
    }
    expect(frames(95)).toBeLessThan(frames(30))
  })

  it('tombol bertahan diabaikan saat membawa bola', () => {
    const next = run(faceOff(), {}, { defend: true, left: true }, 20)
    expect(next.players[2].state).toBe('run')
  })
})
