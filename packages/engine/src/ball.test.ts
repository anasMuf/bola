import { describe, expect, it } from 'vitest'
import { TUNING } from './config/tuning'
import { moveBall } from './systems/ball'

describe('tiang gawang', () => {
  const { length: maxX, width: maxY, goalWidth, postRadius } = TUNING.pitch
  const topPost = maxY / 2 - goalWidth / 2

  it('bola yang menghantam tiang memantul balik, bukan gol atau out', () => {
    const ball = { position: { x: 1, y: topPost }, velocity: { x: -12, y: 0 } }
    let event = { goal: null as string | null, out: false }
    for (let i = 0; i < 30; i++) event = moveBall(ball, 1 / 60)
    expect(event.goal).toBeNull()
    expect(event.out).toBe(false)
    expect(ball.velocity.x).toBeGreaterThan(0)
  })

  it('bola cepat tidak menembus tiang dalam satu langkah', () => {
    const ball = {
      position: { x: 0.1, y: topPost + 0.02 },
      velocity: { x: -40, y: 0 },
    }
    moveBall(ball, 1 / 60)
    expect(ball.velocity.x).toBeGreaterThan(0)
    expect(ball.position.x).toBeGreaterThan(0)
  })

  it('bola ke tengah mulut gawang tetap gol, dan tiang kanan juga memantul', () => {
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
