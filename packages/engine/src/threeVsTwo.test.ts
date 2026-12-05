import { describe, expect, it } from 'vitest'
import { createAiMemory, createMatch, defaultLineup, NO_INPUT, step, think } from './index'
import { createControl, updateControl } from './systems/switching'

const DT = 1 / 60

describe('3 lawan 2', () => {
  const lineup = defaultLineup(3, 2)

  it('membuat 3 pemain biru lalu 2 merah dengan posisi awal berbeda', () => {
    const state = createMatch(lineup, 1, 'home')
    expect(state.players.map((p) => p.team)).toEqual(['home', 'home', 'home', 'away', 'away'])
    const spots = new Set(state.players.map((p) => `${p.position.x},${p.position.y}`))
    expect(spots.size).toBe(5)
  })

  it('kendali merah dimulai di pemain merah pertama', () => {
    const state = createMatch(lineup, 1, 'home')
    const away = createControl('away', 3)
    expect(state.players[away.index]?.team).toBe('away')
  })

  it('Q berputar di antara tiga pemain biru saat bertahan', () => {
    const state = createMatch(lineup, 1, 'away')
    let result = updateControl(createControl('home', 3), state, NO_INPUT, false)
    const seen = new Set([result.control.index])
    for (let i = 0; i < 3; i++) {
      result = updateControl(result.control, state, NO_INPUT, true)
      seen.add(result.control.index)
    }
    expect([...seen].sort()).toEqual([0, 1, 2])
  })

  it('pertandingan AI 5 pemain berjalan stabil selama 30 detik', () => {
    let state = createMatch(lineup, 7, 'home')
    let memories = state.players.map(() => createAiMemory())
    for (let i = 0; i < 30 * 60; i++) {
      const results = state.players.map((_, index) =>
        think(state, index, memories[index] ?? createAiMemory(), DT),
      )
      memories = results.map((r) => r.memory)
      state = step(
        state,
        results.map((r) => r.input),
        DT,
      )
    }
    expect(state.players).toHaveLength(5)
    for (const p of state.players) {
      expect(Number.isFinite(p.position.x + p.position.y)).toBe(true)
    }
  })
})
