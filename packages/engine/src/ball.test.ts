import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import { moveBall } from './systems/ball'
import { mouthsOf } from './systems/goals'

describe('tiang gawang', () => {
  const { length: maxX, width: maxY, goalWidth, postRadius } = TUNING.pitch
  const topPost = maxY / 2 - goalWidth / 2

  it('bola yang menghantam tiang memantul balik, bukan gol atau out', () => {
    const ball = { position: { x: maxX - 1, y: topPost }, velocity: { x: 12, y: 0 } }
    let event = { goal: null as string | null, out: false }
    for (let i = 0; i < 30; i++) event = moveBall(ball, 1 / 60)
    expect(event.goal).toBeNull()
    expect(event.out).toBe(false)
    expect(ball.velocity.x).toBeLessThan(0)
  })

  it('bola cepat tidak menembus tiang dalam satu langkah', () => {
    const ball = {
      position: { x: maxX - 0.1, y: topPost + 0.02 },
      velocity: { x: 40, y: 0 },
    }
    moveBall(ball, 1 / 60)
    expect(ball.velocity.x).toBeLessThan(0)
    expect(ball.position.x).toBeLessThan(maxX)
  })

  it('bola ke tengah mulut gawang tetap gol, dan tiang bawah juga memantul', () => {
    const goal = { position: { x: maxX - 1, y: maxY / 2 }, velocity: { x: 12, y: 0 } }
    let event = { goal: null as string | null, out: false }
    for (let i = 0; i < 30 && !event.goal; i++) event = moveBall(goal, 1 / 60)
    expect(event.goal).toBe('home')
    const post = {
      position: { x: maxX - 1, y: maxY / 2 + goalWidth / 2 + postRadius * 0.5 },
      velocity: { x: 12, y: 0 },
    }
    for (let i = 0; i < 30; i++) moveBall(post, 1 / 60)
    expect(post.velocity.x).toBeLessThan(0)
  })
})

describe('gawang kecil di garis tengah', () => {
  const mouths = mouthsOf('away')

  it('ada dua gawang kecil yang terpisah di garis tengah', () => {
    expect(mouths).toHaveLength(2)
    expect(mouths.every((mouth) => mouth.x === 0)).toBe(true)
    const [a, b] = mouths
    expect(Math.min(a?.high ?? 0, b?.high ?? 0)).toBeLessThan(Math.max(a?.low ?? 0, b?.low ?? 0))
  })

  it('bola ke tengah salah satu gawang kecil menjadi gol merah', () => {
    for (const mouth of mouths) {
      const ball = {
        position: { x: 2, y: (mouth.low + mouth.high) / 2 },
        velocity: { x: -10, y: 0 },
      }
      let event = { goal: null as string | null, out: false }
      for (let i = 0; i < 30 && !event.goal && !event.out; i++) event = moveBall(ball, 1 / 60)
      expect(event.goal).toBe('away')
    }
  })

  it('bola di antara dua gawang kecil keluar, bukan gol', () => {
    const [a, b] = mouths
    const gap = ((a?.high ?? 0) + (b?.low ?? 0)) / 2
    const ball = { position: { x: 2, y: gap }, velocity: { x: -10, y: 0 } }
    let event = { goal: null as string | null, out: false }
    for (let i = 0; i < 30 && !event.goal && !event.out; i++) event = moveBall(ball, 1 / 60)
    expect(event.goal).toBeNull()
    expect(event.out).toBe(true)
  })
})
