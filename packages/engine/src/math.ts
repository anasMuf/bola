export type Vec = { x: number; y: number }

// Math.sqrt jauh lebih cepat daripada Math.hypot, dan angka di lapangan tidak akan meluap
export const length = (v: Vec) => Math.sqrt(v.x * v.x + v.y * v.y)
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const lerp = (min: number, max: number, t: number) => min + (max - min) * t
export const fromAngle = (angle: number): Vec => ({ x: Math.cos(angle), y: Math.sin(angle) })

/** Putar sudut menuju target lewat arah terpendek. */
export const rotateTowards = (from: number, to: number, maxDelta: number) => {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + clamp(diff, -maxDelta, maxDelta)
}

/** Jarak titik ke ruas garis a-b. */
export const distanceToSegment = (point: Vec, a: Vec, b: Vec) => {
  const ab = { x: b.x - a.x, y: b.y - a.y }
  const size = ab.x * ab.x + ab.y * ab.y || 1
  const t = clamp(((point.x - a.x) * ab.x + (point.y - a.y) * ab.y) / size, 0, 1)
  return length({ x: a.x + ab.x * t - point.x, y: a.y + ab.y * t - point.y })
}
