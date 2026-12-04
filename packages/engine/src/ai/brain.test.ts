import { describe, expect, it } from 'vitest'
import { createMatch, type MatchState, NO_INPUT, step } from '../index'
import { distanceToSegment } from '../math'
import { createAiMemory, think } from './brain'

const DT = 1 / 60

const play = (start: MatchState, seconds: number, bothAi = false) => {
  let state = start
  let memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
  const stats = { awayControl: 0, homeControl: 0 }
  for (let i = 0; i < seconds * 60; i++) {
    const results = state.players.map((_, index) =>
      think(state, index, memories[index] ?? createAiMemory(), DT),
    )
    const [h0, h1, a0, a1] = results
    if (!h0 || !h1 || !a0 || !a1) break
    memories = [h0.memory, h1.memory, a0.memory, a1.memory]
    const inputs = bothAi
      ? ([h0.input, h1.input, a0.input, a1.input] as const)
      : ([NO_INPUT, NO_INPUT, a0.input, a1.input] as const)
    state = step(state, inputs, DT)
    if (state.controller !== null) {
      const team = state.players[state.controller]?.team
      if (team === 'away') stats.awayControl++
      if (team === 'home') stats.homeControl++
    }
  }
  return { state, stats }
}

describe('AI', () => {
  it('mencetak gol saat lawan jauh dari bola', () => {
    const start = createMatch()
    start.players[0].position = { x: 18, y: 1 }
    start.players[1].position = { x: 18, y: 11 }
    start.players[2].position = { x: 4, y: 6 }
    start.ball.position = { x: 3.3, y: 6 }
    start.possession = 'away'
    start.controller = 2
    expect(play(start, 10, true).state.score.away).toBeGreaterThan(0)
  })

  it('merebut bola dari lawan yang diam', () => {
    const start = createMatch()
    start.ball.position = { x: 6.7, y: 6 }
    const { state, stats } = play(start, 8)
    expect(stats.awayControl > 0 || state.score.away > 0).toBe(true)
  })

  it('tidak mengubah memori lama', () => {
    const memory = createAiMemory()
    think(createMatch(), 2, memory, DT)
    expect(memory).toEqual(createAiMemory())
  })

  it('hanya menerjang bola yang bisa dijangkau', () => {
    const input = (velocityX: number) => {
      const start = createMatch()
      start.possession = 'home'
      start.players[0].position = { x: 12, y: 6 }
      start.players[2].position = { x: 10, y: 6 }
      start.players[1].position = { x: 1, y: 1 }
      start.players[3].position = { x: 1, y: 11 }
      start.ball = { position: { x: 11, y: 6 }, velocity: { x: velocityX, y: 0 } }
      // lawan dianggap jauh agar jalur ke bola dinilai terbuka
      const memory = {
        ...createAiMemory(),
        seen: [{ x: 1, y: 1 }, { x: 1, y: 11 }, null, null],
      }
      return think(start, 2, memory, DT).input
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

  it('hanya pemain terdekat yang menekan, rekannya menjaga', () => {
    const state = createMatch()
    state.possession = 'away'
    state.controller = 2
    state.players[2].position = { x: 10, y: 6 }
    state.ball.position = { x: 10.7, y: 6 }
    state.players[0].position = { x: 11.5, y: 6 }
    state.players[1].position = { x: 6, y: 2 }

    const near = think(state, 0, createAiMemory(), DT).input
    const far = think(state, 1, createAiMemory(), DT).input
    expect(near.defend || near.tackle).toBe(true)
    expect(far.defend || far.tackle).toBe(false)
  })

  it('rekan tanpa bola membuka ruang, bukan mengejar bola', () => {
    const state = createMatch()
    state.possession = 'home'
    state.controller = 0
    state.players[0].position = { x: 8, y: 6 }
    state.ball.position = { x: 8.7, y: 6 }
    state.players[1].position = { x: 9, y: 6 }
    state.players[2].position = { x: 16, y: 9 }
    state.players[3].position = { x: 16, y: 3 }

    const input = think(state, 1, createAiMemory(), DT).input
    expect(input.pass || input.shoot || input.tackle || input.defend).toBe(false)
    expect(input.up || input.down || input.left || input.right).toBe(true)
  })

  it('memori menyimpan posisi beberapa lawan', () => {
    const state = createMatch()
    state.players[0].position = { x: 10, y: 6 }
    state.players[2].position = { x: 11, y: 6 }
    state.players[3].position = { x: 10, y: 9 }
    const { memory } = think(state, 0, createAiMemory(), DT)
    expect(memory.seen[2]).not.toBeNull()
    expect(memory.seen[3]).not.toBeNull()
  })

  it('rekan tanpa bola keluar dari jalur yang tertutup lawan', () => {
    const state = createMatch()
    state.possession = 'home'
    state.controller = 0
    state.players[0].position = { x: 8, y: 6 }
    state.ball.position = { x: 8.7, y: 6 }
    // lawan berdiri tepat di antara bola dan rekan
    state.players[1].position = { x: 12.7, y: 6 }
    state.players[2].position = { x: 10.5, y: 6 }
    state.players[3].position = { x: 18, y: 11 }
    const input = think(state, 1, createAiMemory(), DT).input
    expect(input.up || input.down).toBe(true)
  })

  it('tidak langsung mengoper sesaat setelah menerima bola tanpa tekanan', () => {
    const state = createMatch()
    state.possession = 'home'
    state.controller = 0
    state.players[0].position = { x: 5, y: 6 }
    state.ball.position = { x: 5.7, y: 6 }
    state.players[1].position = { x: 10, y: 4 }
    state.players[2].position = { x: 18, y: 11 }
    state.players[3].position = { x: 18, y: 1 }
    expect(think(state, 0, createAiMemory(), DT).input.pass).toBe(false)
    expect(think(state, 0, { ...createAiMemory(), held: 1 }, DT).input.pass).toBe(true)
  })

  /** Away menyerang: pembawa di kanan, rekannya di depan. Home 1 bertugas menjaga. */
  const covering = (positioning: number, seconds: number) => {
    let state = createMatch()
    state.possession = 'away'
    state.controller = 2
    state.players[2].position = { x: 14, y: 6 }
    state.ball.position = { x: 13.3, y: 6 }
    state.players[0].position = { x: 12.4, y: 6 }
    state.players[1].position = { x: 6, y: 9 }
    state.players[1].attributes.positioning = positioning
    state.players[3].position = { x: 7, y: 3 }
    let memory = createAiMemory()
    for (let i = 0; i < seconds * 60; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
    }
    const [, me, carrier, mark] = state.players
    return {
      toMark: Math.hypot(me.position.x - mark.position.x, me.position.y - mark.position.y),
      offLane: distanceToSegment(me.position, carrier.position, mark.position),
    }
  }

  it('Positioning tinggi menutup jalur operan, rendah menempel lawan', () => {
    const good = covering(99, 3)
    const poor = covering(1, 3)
    expect(good.offLane).toBeLessThan(0.6)
    expect(good.toMark).toBeGreaterThan(1.5)
    expect(poor.toMark).toBeLessThan(good.toMark - 0.5)
    expect(poor.offLane).toBeGreaterThan(good.offLane)
  })

  /** Away membawa bola ke kiri dan sudah melewati penekan home. Home 1 sebagai pelapis. */
  const lastCover = (positioning: number) => {
    let state = createMatch()
    state.possession = 'away'
    state.controller = 2
    state.players[2].position = { x: 9, y: 6 }
    state.ball.position = { x: 8.3, y: 6 }
    state.players[0].position = { x: 9.8, y: 6.6 }
    // mulai di sisi lawan yang dijaga agar tidak melintasi bola dan menjadi penekan
    state.players[1].position = { x: 5, y: 2.5 }
    state.players[1].attributes.positioning = positioning
    state.players[3].position = { x: 7, y: 2 }
    let memory = createAiMemory()
    for (let i = 0; i < 150; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
    }
    const me = state.players[1]
    return distanceToSegment(me.position, state.ball.position, { x: 0, y: 6 })
  }

  it('Positioning tinggi mundur melapisi saat penekan terlewati', () => {
    expect(lastCover(99)).toBeLessThan(0.6)
    expect(lastCover(1)).toBeGreaterThan(2)
  })

  /** Home 0 membawa bola, lawan berdiri di jalur ke rekannya (home 1). */
  const supporting = (offTheBall: number) => {
    let state = createMatch()
    state.possession = 'home'
    state.controller = 0
    state.players[0].position = { x: 6, y: 6 }
    // pembawa membelakangi gawang lawan: rekan cukup mencari ruang untuk menunggu
    state.players[0].facing = Math.PI
    state.ball.position = { x: 5.3, y: 6 }
    state.players[1].position = { x: 10, y: 6 }
    state.players[1].attributes.offTheBall = offTheBall
    state.players[2].position = { x: 8.8, y: 6 }
    state.players[3].position = { x: 15, y: 6 }
    let memory = createAiMemory()
    for (let i = 0; i < 150; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
    }
    return distanceToSegment(
      state.players[2].position,
      state.ball.position,
      state.players[1].position,
    )
  }

  it('Off the ball tinggi membuka jalur operan, rendah tidak peduli lawan', () => {
    expect(supporting(99)).toBeGreaterThan(1.5)
    expect(supporting(1)).toBeLessThan(1.2)
  })

  /** Away membawa bola ke arah gawang home (kiri); home 0 menekan dari sisi gawang. */
  const pressing = (facing = Math.PI, ballX = 11.3) => {
    const state = createMatch()
    state.possession = 'away'
    state.controller = 2
    state.players[2].position = { x: 12, y: 6 }
    state.players[2].facing = facing
    state.players[2].velocity = { x: -2, y: 0 } // sedang menggiring maju
    state.ball.position = { x: ballX, y: 6 }
    state.players[0].position = { x: ballX - 1.8, y: 6 }
    state.players[1].position = { x: 3, y: 2 }
    state.players[3].position = { x: 15, y: 9 }
    return state
  }

  it('penekan tetap di blok tanpa sprint saat tidak ada pemicu', () => {
    const { input } = think(pressing(), 0, createAiMemory(), DT)
    expect(input.sprint || input.tackle || input.defend).toBe(false)
  })

  const stopped = pressing()
  stopped.players[2].velocity = { x: 0, y: 0 }

  it.each([
    ['sentuhan lepas', pressing(Math.PI, 10.6)],
    ['pembawa membelakangi gawang', pressing(0)],
    ['pembawa berhenti', stopped],
  ])('penekan merebut saat %s', (_, state) => {
    const { input } = think(state, 0, createAiMemory(), DT)
    expect(input.sprint || input.tackle || input.defend).toBe(true)
  })

  it('terlalu lelah untuk press walau ada pemicu', () => {
    const state = pressing(0)
    state.players[0].energy = 0.2
    const { input } = think(state, 0, createAiMemory(), DT)
    expect(input.sprint || input.tackle || input.defend).toBe(false)
  })

  it('di dekat gawang sendiri tetap menekan walau lelah', () => {
    const state = pressing()
    for (const index of [0, 2] as const) state.players[index].position.x -= 7
    state.ball.position.x -= 7
    state.players[0].energy = 0.2
    const { input } = think(state, 0, createAiMemory(), DT)
    // terlalu lelah untuk sprint, tetapi tetap mendatangi bola
    expect(input.right).toBe(true)
  })

  it('Decision tinggi menutup bola dari lebih jauh tanpa menunggu pemicu', () => {
    const lunges = (decision: number) => {
      const state = pressing(Math.PI, 11.3)
      state.players[0].position.x = 9.6
      state.players[0].attributes.decision = decision
      const { input } = think(state, 0, createAiMemory(), DT)
      return input.sprint || input.tackle || input.defend
    }
    expect(lunges(99)).toBe(true)
    expect(lunges(1)).toBe(false)
  })

  /** Away menggiring pelan di luar jangkauan press; kedua home membentuk blok. */
  const blocking = () => {
    let state = pressing()
    state.players[0].position = { x: 5, y: 5 }
    state.players[1].position = { x: 5, y: 7 }
    state.players[3].position = { x: 13, y: 9 }
    let memories = [createAiMemory(), createAiMemory()]
    for (let i = 0; i < 180; i++) {
      const results = [0, 1].map((n) => think(state, n, memories[n] ?? createAiMemory(), DT))
      memories = results.map((result) => result.memory)
      const [a, b] = results
      if (!a || !b) break
      state = step(state, [a.input, b.input, NO_INPUT, NO_INPUT], DT)
      state.players[2].position = { x: 12, y: 6 }
      state.players[2].velocity = { x: -2, y: 0 }
      state.ball = { position: { x: 11.3, y: 6 }, velocity: { x: 0, y: 0 } }
      state.possession = 'away'
      state.controller = 2
    }
    return state
  }

  it('dua pemain bertahan membentuk garis kompak di sisi gawang dari bola', () => {
    const [a, b] = blocking().players
    expect(Math.abs(a.position.x - b.position.x)).toBeLessThan(0.8)
    expect(Math.abs(a.position.y - b.position.y)).toBeGreaterThan(2.4)
    expect(Math.abs(a.position.y - b.position.y)).toBeLessThan(4.5)
    for (const player of [a, b]) {
      expect(11.3 - player.position.x).toBeGreaterThan(1.8)
      expect(11.3 - player.position.x).toBeLessThan(3.5)
    }
  })

  it('saat rekan menekan, pemain kedua diagonal di belakangnya', () => {
    let state = pressing()
    state.players[0].position = { x: 10.2, y: 6 }
    state.players[1].position = { x: 5, y: 9 }
    state.players[3].position = { x: 15, y: 9 }
    let memory = createAiMemory()
    for (let i = 0; i < 180; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
    }
    const me = state.players[1]
    const behind = state.ball.position.x - me.position.x
    expect(behind).toBeGreaterThan(1.4)
    expect(behind).toBeLessThan(3)
    expect(me.position.y - state.ball.position.y).toBeGreaterThan(0.8)
    expect(me.position.y - state.ball.position.y).toBeLessThan(2.4)
  })

  it('pemain di sisi lawan yang sudah di belakang garis turun menutup jalurnya', () => {
    let state = pressing()
    state.players[1].position = { x: 6, y: 9 }
    state.players[1].attributes.positioning = 99
    state.players[3].position = { x: 5, y: 9.5 }
    let memory = createAiMemory()
    for (let i = 0; i < 180; i++) {
      const result = think(state, 1, memory, DT)
      memory = result.memory
      state = step(state, [NO_INPUT, result.input, NO_INPUT, NO_INPUT], DT)
    }
    const [, me, , mark] = state.players
    expect(distanceToSegment(me.position, state.ball.position, mark.position)).toBeLessThan(0.7)
  })
})
