import { describe, expect, it } from 'vitest'
import { createAiMemory, think } from './ai/brain'
import { createMatch, type Input, type MatchState, NO_INPUT, step, TUNING } from './index'

const DT = 1 / 60
type Inputs = [Input, Input, Input, Input]
const idle: Inputs = [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT]

/** Urutan posisi: home 0, home 1, away 0, away 1. */
const place = (ball: [number, number], positions: [number, number][]) => {
  const state = createMatch()
  state.ball.position = { x: ball[0], y: ball[1] }
  for (const [i, [x, y]] of positions.entries()) {
    const player = state.players[i]
    if (!player) continue
    player.position = { x, y }
    player.read = { ...state.ball.position }
  }
  return state
}

const run = (state: MatchState, inputs: Inputs, frames: number) => {
  let next = state
  for (let i = 0; i < frames; i++) next = step(next, inputs, DT)
  return next
}

describe('tekel dengan banyak lawan', () => {
  it.each([2, 3] as const)('badan pembawa (indeks %s) menghalangi tekel', (carrier) => {
    const positions: [number, number][] = [
      [7.9, 6],
      [2, 2],
      [15, 10],
      [15, 2],
    ]
    positions[carrier] = [8.75, 6.2]
    const state = place([8.9, 6], positions)
    state.controller = carrier
    state.possession = 'away'
    const tackler = state.players[0]
    tackler.state = 'tackle'
    tackler.timer = 0.2

    const next = step(state, idle, DT)
    expect(next.players[0].state).toBe('tackle')
    expect(next.players[2].lock).toBe(0)
    expect(next.players[3].lock).toBe(0)
  })

  it('yang kehilangan kontrol adalah pembawa, bukan lawan yang jauh', () => {
    const state = place(
      [8.9, 6],
      [
        [7.9, 6],
        [2, 2],
        [15, 10],
        [9.7, 6],
      ],
    )
    state.controller = 3
    state.possession = 'away'
    state.players[0].state = 'tackle'
    state.players[0].timer = 0.2

    const next = step(state, idle, DT)
    expect(next.players[3].lock).toBeGreaterThan(0)
    expect(next.players[2].lock).toBe(0)
  })
})

describe('rekan satu tim', () => {
  it('tidak merebut bola dari pembawa yang masih menjangkaunya', () => {
    const state = place(
      [8, 6],
      [
        [7.2, 6],
        [8.5, 6],
        [15, 10],
        [15, 2],
      ],
    )
    state.controller = 0
    state.possession = 'home'
    expect(step(state, idle, DT).controller).toBe(0)
  })
})

describe('tombol operan', () => {
  it('tombol yang ditahan sejak bertahan tidak langsung mengoper', () => {
    const state = place(
      [8, 6],
      [
        [7.3, 6],
        [11, 6],
        [18, 11],
        [18, 1],
      ],
    )
    const held: Input = { ...NO_INPUT, defend: true, pass: true }
    const next = run(state, [held, NO_INPUT, NO_INPUT, NO_INPUT], 20)
    expect(next.controller).toBe(0)
    // dilepas lalu ditekan lagi baru mengoper
    const released = run(next, idle, 1)
    const passed = run(released, [{ ...NO_INPUT, pass: true }, NO_INPUT, NO_INPUT, NO_INPUT], 1)
    expect(passed.passTeam).toBe('home')
  })
})

describe('operan meluncur', () => {
  const passing = (rival: [number, number]) => {
    const state = place([6.7, 6], [[6, 6], [12, 6], rival, [18, 11]])
    state.controller = 0
    state.possession = 'home'
    // operan tanpa galat: penerima di tes ini diam, tidak menjemput bola
    state.players[0].attributes.passing = 99
    return run(state, [{ ...NO_INPUT, pass: true }, NO_INPUT, NO_INPUT, NO_INPUT], 1)
  }

  it('lawan di samping pengoper tidak langsung mengambil bola', () => {
    const next = run(passing([6.2, 7.1]), idle, 3)
    expect(next.controller).toBeNull()
    expect(next.passTeam).toBe('home')
  })

  it('operan berakhir saat diterima', () => {
    const next = run(passing([18, 1]), idle, 60)
    expect(next.controller).toBe(1)
    expect(next.passTeam).toBeNull()
  })

  it('operan AI lebih sering sampai ke rekan daripada ke lawan', () => {
    let mate = 0
    let rival = 0
    for (let seed = 1; seed <= 20; seed++) {
      let state = createMatch(undefined, seed * 7919, seed % 2 ? 'home' : 'away')
      let memories = state.players.map(() => createAiMemory())
      for (let frame = 0; frame < 30 / DT; frame++) {
        const results = state.players.map((_, i) =>
          think(state, i, memories[i] ?? createAiMemory(), DT),
        )
        memories = results.map((r) => r.memory)
        const before = state
        state = step(state, results.map((r) => r.input) as Inputs, DT)
        if (before.passTeam && state.controller !== null) {
          if (state.players[state.controller]?.team === before.passTeam) mate++
          else rival++
        }
      }
    }
    expect(mate).toBeGreaterThan(rival)
  })
})

describe('out dan restart', () => {
  it('pantulan badan dihitung sebagai sentuhan terakhir', () => {
    const state = place(
      [18.7, 2],
      [
        [2, 10],
        [2, 4],
        [19.35, 2.3],
        [10, 10],
      ],
    )
    state.ball.velocity = { x: 12, y: 0 }
    state.lastTouch = 'home'
    // tidak bisa mengontrol bola, hanya terbentur
    state.players[2].state = 'stunned'
    state.players[2].timer = 5
    const next = run(state, idle, 60)
    expect(next.possession).toBe('home')
    expect(next.controller).toBe(0)
  })

  const waiting = () => {
    const state = place(
      [10, 6],
      [
        [3, 2],
        [3, 10],
        [12, 6],
        [15, 10],
      ],
    )
    state.restartTeam = 'home'
    return state
  }

  it('lawan tidak bisa mendekati atau mendorong bola', () => {
    const next = run(
      waiting(),
      [NO_INPUT, NO_INPUT, { ...NO_INPUT, left: true, sprint: true }, NO_INPUT],
      90,
    )
    expect(next.ball.position).toEqual({ x: 10, y: 6 })
    expect(next.restartTeam).toBe('home')
    const { x, y } = next.players[2].position
    expect(Math.hypot(x - 10, y - 6)).toBeGreaterThanOrEqual(TUNING.restart.distance - 0.01)
  })

  it('tekel lawan tidak menyentuh bola', () => {
    const state = waiting()
    state.players[2].position = { x: 11.6, y: 6 }
    const next = run(state, [NO_INPUT, NO_INPUT, { ...NO_INPUT, tackle: true }, NO_INPUT], 30)
    expect(next.ball.position).toEqual({ x: 10, y: 6 })
  })
})
