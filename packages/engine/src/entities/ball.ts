import type { Vec } from '../math'

export type Ball = { position: Vec; velocity: Vec }

export const createBall = (position: Vec): Ball => ({
  position: { ...position },
  velocity: { x: 0, y: 0 },
})
