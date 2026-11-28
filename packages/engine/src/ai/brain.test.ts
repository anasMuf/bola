import { describe, expect, it } from 'vitest'
import { createMatch, type MatchState, NO_INPUT, step } from '../index'
import { createAiMemory, think } from './brain'

const DT = 1 / 60

const play = (start: MatchState, seconds: number, bothAi = false) => {
  let state = start
  let home = createAiMemory()
  let away = createAiMemory()
  const stats = { awayControl: 0, homeControl: 0 }
  for (let i = 0; i < seconds * 60; i++) {
    const a = think(state, 'home', home, DT)
    const b = think(state, 'away', away, DT)
    home = a.memory
    away = b.memory
    state = step(state, [bothAi ? a.input : NO_INPUT, b.input], DT)
    if (state.controller === 'away') stats.awayControl++
    if (state.controller === 'home') stats.homeControl++
  }
  return { state, stats }
}

describe('AI', () => {
  it('mencetak gol saat lawan jauh dari bola', () => {
    const start = createMatch()
    start.players[0].position = { x: 1, y: 1 }
    expect(play(start, 10).state.score.away).toBeGreaterThan(0)
  })

  it('merebut bola dari lawan yang diam', () => {
    const start = createMatch()
    start.ball.position = { x: 6.7, y: 6 }
    const { state, stats } = play(start, 8)
    expect(stats.awayControl > 0 || state.score.away > 0).toBe(true)
  })

  it('tidak mengubah memori lama', () => {
    const memory = createAiMemory()
    think(createMatch(), 'away', memory, DT)
    expect(memory).toEqual(createAiMemory())
  })

  it('hanya menerjang bola yang bisa dijangkau', () => {
    const input = (velocityX: number) => {
      const start = createMatch()
      start.possession = 'home'
      start.players[0].position = { x: 12, y: 6 }
      start.players[1].position = { x: 10, y: 6 }
      start.ball = { position: { x: 11, y: 6 }, velocity: { x: velocityX, y: 0 } }
      // lawan dianggap jauh agar jalur ke bola dinilai terbuka
      const memory = { ...createAiMemory(), seen: { x: 1, y: 1 } }
      return think(start, 'away', memory, DT).input
    }
    // bola kabur cepat: jangan menerjang
    expect(input(6).tackle).toBe(false)
    // bola mendatangi: boleh menerjang
    expect(input(-6).tackle).toBe(true)
  })

  it('AI lawan AI: kedua pihak berduel dan bisa mencetak gol', () => {
    const total = { home: 0, away: 0, goals: 0 }
    for (const y of [3, 4.5, 7.5, 9]) {
      const start = createMatch()
      start.ball.position.y = y
      const { state, stats } = play(start, 30, true)
      total.home += stats.homeControl
      total.away += stats.awayControl
      total.goals += state.score.home + state.score.away
    }
    expect(total.home).toBeGreaterThan(600)
    expect(total.away).toBeGreaterThan(600)
    expect(total.goals).toBeGreaterThan(0)
  })
})
