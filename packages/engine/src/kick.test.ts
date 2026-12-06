import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import { type GameEvent, type Input, NO_INPUT, step } from './index'
import { moveBall } from './systems/ball'
import { neededPassSpeed } from './systems/kick'
import { tryPass } from './systems/pass'
import { soloMatch } from './test-utils'

const MID = TUNING.pitch.width / 2
const DT = 1 / 60
const speedOf = (v: { x: number; y: number }) => Math.hypot(v.x, v.y)

/** Home 0 memegang bola menghadap rekan, `distance` m di depannya. Lawan jauh. */
const passScene = (distance: number, seed = 1) => {
  const state = soloMatch()
  state.seed = seed
  state.players[0].position = { x: 8, y: MID }
  state.players[0].facing = 0
  state.players[1].position = { x: 8 + distance, y: MID }
  state.ball.position = { x: 8.7, y: MID }
  state.controller = 0
  return state
}

const passEvent = (state: ReturnType<typeof passScene>): Extract<GameEvent, { type: 'operan' }> => {
  const events: GameEvent[] = []
  tryPass(state, state.players[0], NO_INPUT, events)
  const event = events.find((e) => e.type === 'operan')
  if (event?.type !== 'operan') throw new Error('tidak ada operan')
  return event
}

describe('bobot operan', () => {
  it('operan jauh lebih kencang daripada operan pendek', () => {
    expect(neededPassSpeed(30)).toBeGreaterThan(neededPassSpeed(6) * 1.4)
  })

  it('bola tiba di rekan dengan kecepatan yang wajar, bukan terlalu pelan atau terlalu keras', () => {
    for (const distance of [6, 15, 28]) {
      const state = passScene(distance)
      state.players[0].attributes.passing = 99
      const { speed } = passEvent(state)
      // jalankan bola sampai sejauh sasaran
      const ball = { position: { ...state.ball.position }, velocity: { ...state.ball.velocity } }
      const target = state.players[1].position.x
      let frames = 0
      while (ball.position.x < target && speedOf(ball.velocity) > 0.5 && frames < 600) {
        moveBall(ball, DT)
        frames++
      }
      expect(ball.position.x).toBeGreaterThan(target - 1.5)
      const arrival = speedOf(ball.velocity)
      expect(arrival).toBeGreaterThan(TUNING.pass.flightEndSpeed)
      expect(arrival).toBeLessThan(speed)
    }
  })

  it('Passing tinggi membuat bobot lebih konsisten', () => {
    const spread = (passing: number) => {
      const ratios: number[] = []
      for (let seed = 1; seed <= 60; seed++) {
        const state = passScene(18, seed)
        state.players[0].attributes.passing = passing
        const event = passEvent(state)
        ratios.push(event.speed / event.idealSpeed)
      }
      const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length
      return Math.sqrt(ratios.reduce((a, b) => a + (b - mean) ** 2, 0) / ratios.length)
    }
    expect(spread(40)).toBeGreaterThan(spread(90) * 1.5)
  })

  it('Strength dan Passing membatasi operan jauh: yang lemah kurang kencang', () => {
    const speed = (strength: number, passing: number) => {
      const state = passScene(45, 3)
      state.players[0].attributes.strength = strength
      state.players[0].attributes.passing = passing
      return passEvent(state).speed
    }
    expect(speed(95, 90)).toBeGreaterThan(speed(10, 40) * 1.12)
  })

  it('operan pendek tidak dibatasi tenaga: pemain lemah pun bisa mengopernya dengan bobot pas', () => {
    const state = passScene(5)
    state.players[0].attributes.strength = 5
    state.players[0].attributes.passing = 90
    const event = passEvent(state)
    expect(event.speed / event.idealSpeed).toBeGreaterThan(0.9)
    expect(event.speed / event.idealSpeed).toBeLessThan(1.1)
  })
})

describe('sudut badan saat mengoper', () => {
  const run = (facing: number, distance: number, seed = 1) => {
    const state = passScene(distance, seed)
    state.players[0].facing = facing
    state.players[0].attributes.strength = 60
    return passEvent(state)
  }

  it('membelakangi arah operan melemahkan operan jauh', () => {
    const front = run(0, 36).speed
    const back = run(Math.PI, 36).speed
    expect(back).toBeLessThan(front * 0.9)
  })

  it('membelakangi arah operan membuat arahnya kurang akurat', () => {
    const error = (facing: number) => {
      let total = 0
      for (let seed = 1; seed <= 80; seed++) {
        const event = run(facing, 14, seed)
        total += Math.abs(event.actual - event.ideal)
      }
      return total / 80
    }
    expect(error(Math.PI)).toBeGreaterThan(error(0) * 1.2)
  })

  it('stance dicatat 0 saat menghadap dan 1 saat membelakangi', () => {
    expect(run(0, 10).stance).toBeCloseTo(0, 2)
    expect(run(Math.PI, 10).stance).toBeCloseTo(1, 2)
  })
})

const NONE: Input = { ...NO_INPUT }

/** Tembak dari 12 m menghadap gawang; kembalikan peristiwa tembakannya. */
const shot = (setup: (state: ReturnType<typeof soloMatch>) => void, seed = 1) => {
  let state = soloMatch()
  state.seed = seed
  const x = TUNING.pitch.length - 12
  state.players[0].position = { x, y: MID }
  state.players[0].facing = 0
  state.players[0].charging = true
  state.players[0].charge = 0.8
  state.ball.position = { x: x + 0.7, y: MID }
  state.controller = 0
  setup(state)
  const events: GameEvent[] = []
  state = step(state, [NONE, NONE, NONE, NONE], DT, events)
  const event = events.find((e) => e.type === 'tembak')
  if (event?.type !== 'tembak') throw new Error('tidak ada tembakan')
  return event
}

describe('tenaga tembakan', () => {
  it('Strength dan Shooting menambah tenaga', () => {
    const power = (strength: number, shooting: number) =>
      shot((s) => {
        s.players[0].attributes.strength = strength
        s.players[0].attributes.shooting = shooting
      }).speed
    expect(power(95, 95)).toBeGreaterThan(power(10, 40) * 1.2)
  })

  it('berlari ke arah gawang menambah tenaga, menjauh mengurangi', () => {
    const power = (vx: number) =>
      shot((s) => {
        s.players[0].velocity = { x: vx, y: 0 }
      }).speed
    expect(power(5)).toBeGreaterThan(power(0) + TUNING.kick.carry * 4)
    expect(power(-5)).toBeLessThan(power(0) - TUNING.kick.carry * 4)
  })

  it('lelah melemahkan tembakan', () => {
    const power = (energy: number) =>
      shot((s) => {
        s.players[0].energy = energy
      }).speed
    expect(power(0)).toBeLessThan(power(1) * 0.92)
  })

  it('muatan penuh lebih kencang tetapi lebih liar', () => {
    const run = (charge: number) => {
      let speed = 0
      let error = 0
      for (let seed = 1; seed <= 60; seed++) {
        const event = shot((s) => {
          s.players[0].charge = charge
          s.players[0].attributes.shooting = 50
        }, seed)
        speed += event.speed / 60
        error += Math.abs(event.actual - event.ideal) / 60
      }
      return { speed, error }
    }
    const soft = run(0.25)
    const hard = run(1)
    expect(hard.speed).toBeGreaterThan(soft.speed * 1.5)
    expect(hard.error).toBeGreaterThan(soft.error)
  })

  it('menembak sambil sprint kurang akurat, kecuali Agility tinggi', () => {
    const error = (agility: number) => {
      let total = 0
      for (let seed = 1; seed <= 80; seed++) {
        const event = shot((s) => {
          s.players[0].velocity = { x: TUNING.player.sprintSpeed, y: 0 }
          s.players[0].attributes.agility = agility
          s.players[0].attributes.shooting = 50
        }, seed)
        total += Math.abs(event.actual - event.ideal)
      }
      return total / 80
    }
    expect(error(10)).toBeGreaterThan(error(95) * 1.1)
  })
})
