/**
 * Ujian aksi: tiap atribut dinilai dari apa yang terjadi saat pemain melakukan aksinya,
 * bukan dari menang atau kalah. Satu pemain (home 0) diberi atribut 90 atau 40, semua hal lain
 * sama (atribut dasar acak 45-85, posisi awal acak, AI di semua pemain), lalu sampel aksinya
 * dibandingkan. Hasil: rata-rata di tiap level, nilai z (selisih dibagi galat baku), dan vonis.
 */
import {
  type Attributes,
  createAiMemory,
  createAttributes,
  createMatch,
  createRecorder,
  type Lineup,
  type Samples,
  step,
  summarize,
  think,
} from '../src/index'

// engine tidak memuat tipe DOM/Node
declare const console: { log(message: string): void }
declare const process: { env: Record<string, string | undefined> }

export const MATCHES = Number(process.env.AKSI_MATCHES ?? 100)
/** Efeknya kecil dan kejadiannya jarang, jadi butuh lebih banyak pertandingan agar terbaca. */
const EXTRA: Record<string, number> = { vision: 250, decision: 250, passing: 200 }
const ONLY = process.env.AKSI_ONLY?.split(',')
const DT = 1 / 60
const SUBJECT = 0

/** Arah yang benar: 1 jika nilai yang lebih tinggi lebih baik, -1 jika lebih rendah lebih baik. */
export const PLAN: Record<string, [metric: string, better: 1 | -1][]> = {
  passing: [
    ['operan sampai', 1],
    ['operan galat (derajat)', -1],
    ['bobot operan galat (%)', -1],
  ],
  shooting: [
    ['tembakan on target', 1],
    ['tembakan galat (derajat)', -1],
    ['tenaga tembakan (pengali)', 1],
  ],
  vision: [['pelari terlihat saat ada rekan berlari', 1]],
  tackling: [['tekanan berujung rebut bola', 1]],
  dribbling: [['bola dipertahankan dari tekanan', 1]],
  strength: [
    ['tenaga tembakan (pengali)', 1],
    ['bola dipertahankan dari tekanan', 1],
    ['tekanan berujung rebut bola', 1],
  ],
  firstTouch: [['kontrol pertama bersih', 1]],
  anticipation: [['jeda bereaksi pada operan lawan (s)', -1]],
  positioning: [['jarak penutup terakhir ke garis bola-gawang (m)', -1]],
  offTheBall: [['operan ke dia sampai', 1]],
  decision: [['tekel menang', 1]],
  flair: [['bola dipertahankan dari tekanan', 1]],
  composure: [
    ['operan sampai saat ditekan', 1],
    ['bobot operan galat saat ditekan (%)', -1],
    ['tembakan galat saat ditekan (derajat)', -1],
  ],
}

const play = (name: string, level: number, seed: number): Samples => {
  let r = seed * 48271
  const random = () => {
    r = (r * 48271) % 2147483647
    return r / 2147483647
  }
  random()
  random()
  const base = createAttributes()
  for (const key of Object.keys(base) as (keyof Attributes)[])
    base[key] = Math.round(45 + random() * 40)
  const subject = { ...base, [name]: level }
  const lineup: Lineup = [
    [subject, { ...base }],
    [{ ...base }, { ...base }],
  ]
  let match = createMatch(lineup, seed * 7919)
  match.ball.position.y = 2 + random() * 8
  for (const player of match.players) {
    player.position.x += random() * 2 - 1
    player.position.y += random() * 6 - 3
  }
  const recorder = createRecorder()
  let memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
  for (let frame = 0; frame < 60 / DT; frame++) {
    const results = match.players.map((_, index) =>
      think(match, index, memories[index] ?? createAiMemory(), DT),
    )
    const [r0, r1, r2, r3] = results
    if (!r0 || !r1 || !r2 || !r3) break
    memories = [r0.memory, r1.memory, r2.memory, r3.memory]
    const before = match
    match = step(match, [r0.input, r1.input, r2.input, r3.input], DT, recorder.log)
    recorder.observe(before, match, [r0.input, r1.input, r2.input, r3.input])
  }
  return summarize(recorder.log, SUBJECT)
}

const stats = (values: number[]) => {
  const n = values.length
  const mean = n ? values.reduce((a, b) => a + b, 0) / n : 0
  const variance = n > 1 ? values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0
  return { n, mean, variance }
}

/** Cetak tabel ujian untuk atribut yang indeksnya (mod `parts`) sama dengan `part`. */
export const report = (part: number, parts: number) => {
  for (const [index, [name, checks]] of Object.entries(PLAN).entries()) {
    if (index % parts !== part) continue
    if (ONLY && !ONLY.includes(name)) continue
    const pooled: Record<'low' | 'high', Samples> = { low: {}, high: {} }
    for (const [level, key] of [
      [40, 'low'],
      [90, 'high'],
    ] as const) {
      for (let seed = 1; seed <= (EXTRA[name] ?? MATCHES); seed++) {
        for (const [metric, values] of Object.entries(play(name, level, seed))) {
          const list = pooled[key][metric] ?? []
          list.push(...values)
          pooled[key][metric] = list
        }
      }
    }
    for (const [metric, better] of checks) {
      const low = stats(pooled.low[metric] ?? [])
      const high = stats(pooled.high[metric] ?? [])
      const error = Math.sqrt(low.variance / (low.n || 1) + high.variance / (high.n || 1))
      const z = error > 0 ? ((high.mean - low.mean) * better) / error : 0
      const verdict = z > 2 ? 'benar' : z < -2 ? 'TERBALIK' : 'tidak terasa'
      console.log(
        `| ${name} | ${metric} | ${low.mean.toFixed(2)} (${low.n}) | ${high.mean.toFixed(2)} (${high.n}) | ${z.toFixed(1)} | ${verdict} |`,
      )
    }
  }
}
