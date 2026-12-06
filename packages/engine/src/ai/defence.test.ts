import { describe, expect, it } from 'vitest'
import { TUNING } from '../config/tuning'
import { createMatch, defaultLineup, type MatchState, NO_INPUT, step } from '../index'
import { distanceToSegment } from '../math'
import { createAiMemory, roleOf, think } from './brain'

const DT = 1 / 60
const L = TUNING.pitch.length
const MID = TUNING.pitch.width / 2
const { standoff, coverDepth } = TUNING.ai.shape
const GOAL = { x: L, y: MID } // gawang besar yang dijaga merah

/**
 * Biru 0 membawa bola ke gawang besar; merah (index 2 dan 3) bertahan.
 * `depth`: jarak bola ke garis gawang. Penekan (merah 2) mulai di titik jaganya.
 */
const scene = (depth = 22, ballY = MID) => {
  const state = createMatch()
  const ballX = L - depth
  state.possession = 'home'
  state.controller = 0
  state.players[0].position = { x: ballX - 0.7, y: ballY }
  state.players[0].facing = 0
  state.players[0].velocity = { x: 4, y: 0 } // sedang menggiring maju
  state.ball.position = { x: ballX, y: ballY }
  state.players[1].position = { x: ballX - 10, y: 8 }
  state.players[2].position = { x: ballX + standoff, y: ballY }
  state.players[3].position = { x: ballX + standoff + coverDepth, y: ballY }
  return state
}

const engages = (state: MatchState, index = 2) => {
  const { input } = think(state, index, createAiMemory(), DT)
  return input.sprint || input.tackle || input.defend
}

/** Jalankan merah (2 dan 3) dengan biru dibekukan di tempatnya. */
const settle = (start: MatchState, seconds: number, tweak?: (state: MatchState) => void) => {
  let state = start
  let memories = [createAiMemory(), createAiMemory()]
  const carrier = { position: { ...state.players[0].position }, ball: { ...state.ball.position } }
  for (let i = 0; i < seconds * 60; i++) {
    const results = [2, 3].map((n) => think(state, n, memories[n - 2] ?? createAiMemory(), DT))
    memories = results.map((result) => result.memory)
    const [a, b] = results
    if (!a || !b) break
    state = step(state, [NO_INPUT, NO_INPUT, a.input, b.input], DT)
    state.players[0].position = { ...carrier.position }
    state.players[0].velocity = { x: 4, y: 0 }
    state.ball = { position: { ...carrier.ball }, velocity: { x: 0, y: 0 } }
    state.possession = 'home'
    state.controller = 0
    tweak?.(state)
  }
  return state
}

describe('bertahan sebagai unit', () => {
  it('peran ditentukan per momen dari jarak ke bola', () => {
    const state = scene()
    expect(roleOf(state, state.players[2])).toBe('tekan')
    expect(roleOf(state, state.players[3])).toBe('lapis')
    // bola pindah ke sisi lain: perannya bertukar
    state.players[2].position = { x: L - 2, y: MID }
    state.players[3].position = { x: L - 22 + standoff, y: MID }
    expect(roleOf(state, state.players[2])).toBe('lapis')
    expect(roleOf(state, state.players[3])).toBe('tekan')
  })

  it('pemain ketiga menjadi seimbang', () => {
    const state = createMatch(defaultLineup(1, 3))
    state.possession = 'home'
    state.controller = 0
    state.ball.position = { x: 30, y: MID }
    state.players[0].position = { x: 29.3, y: MID }
    state.players[1].position = { x: 36, y: MID }
    state.players[2].position = { x: 40, y: MID }
    state.players[3].position = { x: 44, y: MID }
    const roles = state.players.slice(1).map((player) => roleOf(state, player))
    expect(roles).toEqual(['tekan', 'lapis', 'seimbang'])
  })

  it('penekan menjaga jarak tanpa sprint saat tidak ada pemicu', () => {
    expect(engages(scene())).toBe(false)
  })

  it.each([
    ['sentuhan lepas', (s: MatchState) => (s.ball.position.x += 1.5)],
    ['pembawa membelakangi gawang', (s: MatchState) => (s.players[0].facing = Math.PI)],
    ['pembawa berhenti', (s: MatchState) => (s.players[0].velocity = { x: 0, y: 0 })],
  ])('penekan merebut saat %s', (_, change) => {
    const state = scene()
    change(state)
    expect(engages(state)).toBe(true)
  })

  it('terlalu lelah untuk press walau ada pemicu', () => {
    const state = scene()
    state.players[0].facing = Math.PI
    state.players[2].energy = 0.2
    expect(engages(state)).toBe(false)
  })

  it('di dekat gawang sendiri tetap menekan walau lelah', () => {
    const state = scene(8)
    state.players[2].energy = 0.2
    const { input } = think(state, 2, createAiMemory(), DT)
    // terlalu lelah untuk sprint, tetapi tetap mendatangi bola
    expect(input.left).toBe(true)
  })

  it('hanya penekan yang menyerbu; pelapis tetap menjaga ruang', () => {
    const state = scene()
    state.players[0].facing = Math.PI
    expect(engages(state, 2)).toBe(true)
    const cover = think(state, 3, createAiMemory(), DT).input
    expect(cover.tackle || cover.defend).toBe(false)
  })

  it('Decision tinggi menutup bola dari lebih jauh tanpa menunggu pemicu', () => {
    const lunges = (decision: number) => {
      const state = scene()
      state.players[2].position = { x: state.ball.position.x + 2.1, y: MID }
      state.players[2].attributes.decision = decision
      return engages(state)
    }
    expect(lunges(99)).toBe(true)
    expect(lunges(1)).toBe(false)
  })

  it('unit rapat: penekan di jalur bola, pelapis di belakangnya menuju tengah gawang', () => {
    const ballY = MID + 10
    const state = settle(scene(22, ballY), 8)
    const [, , presser, cover] = state.players
    const ball = state.ball.position
    // penekan: sejarak `standoff` dari bola di sisi gawang
    expect(presser.position.x - ball.x).toBeGreaterThan(standoff - 1.5)
    expect(presser.position.x - ball.x).toBeLessThan(standoff + 1.5)
    // pelapis: lebih dalam dan bergeser ke arah tengah gawang, bukan menempel bola
    expect(cover.position.x - presser.position.x).toBeGreaterThan(coverDepth - 2)
    expect(cover.position.x - presser.position.x).toBeLessThan(coverDepth + 2)
    expect(Math.abs(cover.position.y - MID)).toBeLessThan(Math.abs(presser.position.y - MID))
  })

  it('bola jauh dari gawang: unit tidak naik melewati batas garis', () => {
    const state = settle(scene(45), 8)
    for (const player of [state.players[2], state.players[3]]) {
      expect(L - player.position.x).toBeLessThanOrEqual(TUNING.ai.shape.maxLine + 1.5)
    }
  })

  /** Pelapis dengan penyerang kedua di sisi gawang: ruang atau pemain? */
  const covering = (positioning: number) => {
    const start = scene(22, MID)
    start.players[1].position = { x: L - 14, y: MID + 16 }
    start.players[3].attributes.positioning = positioning
    const state = settle(start, 8, (s) => {
      s.players[1].position = { x: L - 14, y: MID + 16 }
    })
    const [, mark, , me] = state.players
    return {
      toMark: Math.hypot(me.position.x - mark.position.x, me.position.y - mark.position.y),
      offGoalLine: distanceToSegment(me.position, state.ball.position, GOAL),
    }
  }

  it('Positioning tinggi menjaga ruang, rendah menempel penyerang', () => {
    const good = covering(99)
    const poor = covering(1)
    expect(poor.toMark).toBeLessThan(good.toMark - 4)
    expect(good.offGoalLine).toBeLessThan(poor.offGoalLine)
  })

  /** Biru sudah melewati penekan: merah 3 sendirian di sisi gawang. */
  const lastCover = (positioning: number) => {
    const state = scene(12)
    state.players[2].position = { x: L - 14.5, y: MID + 1 }
    state.players[3].position = { x: L - 6, y: MID - 6 }
    state.players[3].attributes.positioning = positioning
    state.players[1].position = { x: L - 8, y: MID - 9 }
    const result = settle(state, 4, (s) => {
      s.players[1].position = { x: L - 8, y: MID - 9 }
      s.players[2].position = { x: L - 14.5, y: MID + 1 }
    })
    return distanceToSegment(result.players[3].position, result.ball.position, GOAL)
  }

  it('Positioning tinggi mundur melapisi saat penekan terlewati', () => {
    expect(lastCover(99)).toBeLessThan(1)
    expect(lastCover(1)).toBeGreaterThan(lastCover(99) + 2)
  })
})
