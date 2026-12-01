/** Alat bantu AI yang dipakai bersama oleh modul perilaku. */
import { type Input, NO_INPUT } from '../input'
import { length, type Vec } from '../math'

export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })

export const unit = (v: Vec): Vec => {
  const size = length(v) || 1
  return { x: v.x / size, y: v.y / size }
}

/** Ubah arah bebas menjadi kombinasi 8 arah, sama seperti pemain manusia. */
export const steer = (direction: Vec): Input => {
  const { x, y } = unit(direction)
  return { ...NO_INPUT, left: x < -0.38, right: x > 0.38, up: y < -0.38, down: y > 0.38 }
}
