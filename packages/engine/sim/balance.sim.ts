/**
 * Simulasi keseimbangan: AI lawan AI, 300 pertandingan 1 menit per baris.
 * Tiap pertandingan memakai atribut dasar acak (45-85) yang sama untuk kedua pemain,
 * lalu satu atribut dibuat 90 melawan 40. Posisi awal juga diacak.
 */
import { it } from 'vitest'
import {
  type Attributes,
  createAiMemory,
  createAttributes,
  createMatch,
  step,
  think,
} from '../src/index'

// engine tidak memuat tipe DOM/Node
declare const console: { log(message: string): void }

const MATCHES = 300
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
  let match = createMatch(strongIsHome ? [strong, weak] : [weak, strong], seed * 7919)
  match.ball.position.y = 2 + random() * 8
  for (const player of match.players) {
    player.position.x += random() * 2 - 1
    player.position.y += random() * 6 - 3
  }

  let a = createAiMemory()
  let b = createAiMemory()
  for (let frame = 0; frame < 60 / DT; frame++) {
    const home = think(match, 'home', a, DT)
    const away = think(match, 'away', b, DT)
    a = home.memory
    b = away.memory
    match = step(match, [home.input, away.input], DT)
  }
  const { home, away } = match.score
  return strongIsHome ? [home, away] : [away, home]
}

it('keseimbangan atribut', () => {
  console.log('| Atribut (90 vs 40) | Menang | Kalah | Seri | Gol |')
  console.log('|---|---|---|---|---|')
  for (const name of ['sama', ...Object.keys(createAttributes())]) {
    const total = { win: 0, lose: 0, draw: 0, for: 0, against: 0 }
    for (let seed = 1; seed <= MATCHES; seed++) {
      const [mine = 0, theirs = 0] = play(name, seed)
      total.for += mine
      total.against += theirs
      total[mine > theirs ? 'win' : mine < theirs ? 'lose' : 'draw']++
    }
    const pct = (n: number) => `${Math.round((n / MATCHES) * 100)}%`
    console.log(
      `| ${name} | ${pct(total.win)} | ${pct(total.lose)} | ${pct(total.draw)} | ${total.for}-${total.against} |`,
    )
  }
})
