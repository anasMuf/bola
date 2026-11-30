/**
 * Simulasi keseimbangan: AI lawan AI, 1000 pertandingan 1 menit per baris (150 pada mode cepat).
 * Tiap pertandingan memakai atribut dasar acak (45-85) yang sama untuk kedua tim,
 * lalu satu atribut dibuat 90 melawan 40. Posisi awal juga diacak.
 * Kolom tabel: atribut, menang, kalah, seri, gol, operan per menit dan
 * persentase operan sampai (dua kolom terakhir dihitung untuk kedua tim).
 * Baris dibagi ke dua berkas agar berjalan paralel.
 */
import {
  type Attributes,
  createAiMemory,
  createAttributes,
  createMatch,
  type Lineup,
  step,
  think,
} from '../src/index'

// engine tidak memuat tipe DOM/Node
declare const console: { log(message: string): void }
declare const process: { env: Record<string, string | undefined> }

export const MATCHES = Number(process.env.SIM_MATCHES ?? 1000)
const DT = 1 / 60

const play = (name: string, seed: number) => {
  let r = seed * 48271
  const random = () => {
    r = (r * 48271) % 2147483647
    return r / 2147483647
  }
  random()
  random()
  const base = createAttributes()
  const keys = Object.keys(base) as (keyof Attributes)[]
  for (const key of keys) base[key] = Math.round(45 + random() * 40)

  const strong = name === 'sama' ? base : { ...base, [name]: 90 }
  const weak = name === 'sama' ? base : { ...base, [name]: 40 }
  const strongIsHome = seed % 2 === 0 // sisi digilir
  const strongLine: [Attributes, Attributes] = [{ ...strong }, { ...strong }]
  const weakLine: [Attributes, Attributes] = [{ ...weak }, { ...weak }]
  const lineup: Lineup = strongIsHome ? [strongLine, weakLine] : [weakLine, strongLine]
  let match = createMatch(lineup, seed * 7919)
  match.ball.position.y = 2 + random() * 8
  for (const player of match.players) {
    player.position.x += random() * 2 - 1
    player.position.y += random() * 6 - 3
  }

  let memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
  const passes = { total: 0, completed: 0 }
  let passing: string | null = null
  for (let frame = 0; frame < 60 / DT; frame++) {
    const results = match.players.map((_, index) =>
      think(match, index, memories[index] ?? createAiMemory(), DT),
    )
    const [r0, r1, r2, r3] = results
    if (!r0 || !r1 || !r2 || !r3) break
    memories = [r0.memory, r1.memory, r2.memory, r3.memory]
    const before = match
    match = step(match, [r0.input, r1.input, r2.input, r3.input], DT)
    // operan dihitung sampai jika pemegang bola berikutnya satu tim dengan pengoper
    if (match.passTeam && !before.passTeam) {
      passes.total++
      passing = match.passTeam
    }
    if (passing && match.controller !== null) {
      if (match.players[match.controller]?.team === passing) passes.completed++
      passing = null
    }
    if (match.pause > 0) passing = null
  }
  const { home, away } = match.score
  const [mine, theirs] = strongIsHome ? [home, away] : [away, home]
  return { mine, theirs, passes }
}

export const ROWS = ['sama', ...Object.keys(createAttributes())]

/** Cetak satu baris tabel untuk tiap atribut bagian ini. */
export const report = (part: number, parts: number) => {
  for (const [index, name] of ROWS.entries()) {
    if (index % parts !== part) continue
    const total = { win: 0, lose: 0, draw: 0, for: 0, against: 0, passes: 0, completed: 0 }
    for (let seed = 1; seed <= MATCHES; seed++) {
      const { mine, theirs, passes } = play(name, seed)
      total.for += mine
      total.against += theirs
      total.passes += passes.total
      total.completed += passes.completed
      total[mine > theirs ? 'win' : mine < theirs ? 'lose' : 'draw']++
    }
    const pct = (n: number, of = MATCHES) => `${Math.round((n / (of || 1)) * 100)}%`
    console.log(
      `| ${name} | ${pct(total.win)} | ${pct(total.lose)} | ${pct(total.draw)} | ${total.for}-${total.against} | ${(total.passes / MATCHES).toFixed(1)} | ${pct(total.completed, total.passes)} |`,
    )
  }
}
