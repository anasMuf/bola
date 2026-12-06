import { TUNING } from '../config/tuning'
import type { Vec } from '../math'
import { type Attributes, createAttributes } from './attributes'
import { type Ball, createBall } from './ball'
import { createPlayer, type Player, type Team } from './player'

/** Minimal empat pemain (2v2); tim bisa lebih besar, misalnya 3v2. */
export type Roster = [Player, Player, Player, Player, ...Player[]]

export type MatchState = {
  players: Roster // semua pemain home dulu (urut slot), lalu away
  ball: Ball
  controller: number | null // indeks pemain yang sedang menguasai bola
  possession: Team | null // tim yang sedang menyerang, null = bola lepas
  lastTouch: Team | null // tim yang terakhir menyentuh bola, untuk aturan out
  restartTeam: Team | null // tim yang berhak memulai lagi setelah out atau kickoff
  passTeam: Team | null // tim yang operannya sedang meluncur, null jika tidak ada
  looseTime: number // lama bola di luar jangkauan pemegangnya
  score: Record<Team, number>
  time: number
  pause: number // sisa jeda setelah gol
  seed: number // sumber acak yang bisa diulang, untuk melencengnya tembakan
}

/** Atribut tiap pemain, per tim. Jumlah pemain tiap tim bisa berbeda (misalnya 3v2). */
export type Lineup = [Attributes[], Attributes[]]

export const defaultLineup = (home = 2, away = 2): Lineup => [
  Array.from({ length: home }, () => createAttributes()),
  Array.from({ length: away }, () => createAttributes()),
]

/**
 * Posisi awal (bagian dari panjang dan lebar). Biru memulai dekat garis tengah untuk menyerang
 * gawang besar; merah menunggu di depan gawang besar sebagai pemain bertahan.
 */
const START_SPOTS = {
  home: [
    { x: 0.12, y: 0.5 },
    { x: 0.2, y: 0.32 },
    { x: 0.2, y: 0.68 },
    { x: 0.3, y: 0.5 },
  ],
  away: [
    { x: 0.78, y: 0.42 },
    { x: 0.78, y: 0.58 },
    { x: 0.7, y: 0.5 },
    { x: 0.66, y: 0.3 },
  ],
} as const

export const kickoff = (
  [homeLine, awayLine]: Lineup,
  startingTeam: Team | null = null,
): Pick<
  MatchState,
  | 'players'
  | 'ball'
  | 'controller'
  | 'possession'
  | 'looseTime'
  | 'lastTouch'
  | 'restartTeam'
  | 'passTeam'
> => {
  const { length, width } = TUNING.pitch
  const spot = (team: Team, slot: number): Vec => {
    const spots = START_SPOTS[team]
    const base = spots[slot % spots.length] ?? spots[0]
    return { x: length * base.x, y: width * base.y }
  }
  const home = homeLine.map((attributes, slot) =>
    createPlayer('home', slot, spot('home', slot), attributes),
  )
  const away = awayLine.map((attributes, slot) =>
    createPlayer('away', slot, spot('away', slot), attributes),
  )
  const players = [...home, ...away] as Roster
  // tim yang memulai langsung memegang bola di depannya; tanpa pilihan, bola di tengah
  const controller = startingTeam === 'home' ? 0 : startingTeam === 'away' ? home.length : null
  const starter = controller === null ? undefined : players[controller]
  return {
    players,
    ball: starter
      ? createBall({
          x: starter.position.x + (startingTeam === 'home' ? 0.7 : -0.7),
          y: starter.position.y,
        })
      : createBall({ x: length / 2, y: width / 2 }),
    controller,
    possession: startingTeam,
    lastTouch: null,
    restartTeam: startingTeam,
    passTeam: null,
    looseTime: 0,
  }
}

export const createMatch = (
  lineup: Lineup = defaultLineup(),
  seed = 1,
  startingTeam: Team | null = null,
): MatchState => ({
  seed,
  ...kickoff(lineup, startingTeam),
  score: { home: 0, away: 0 },
  time: 0,
  pause: 0,
})

const clonePlayer = (player: Player): Player => ({
  ...player,
  position: { ...player.position },
  velocity: { ...player.velocity },
  read: { ...player.read },
  pending: player.pending ? { ...player.pending } : null,
})

export const cloneMatch = ({ players, ball, score, ...rest }: MatchState): MatchState => ({
  ...rest,
  score: { ...score },
  players: players.map(clonePlayer) as Roster,
  ball: { position: { ...ball.position }, velocity: { ...ball.velocity } },
})

/** Pemain satu tim, urut slot. */
export const teamPlayers = (state: MatchState, team: Team): Player[] =>
  state.players.filter((player) => player.team === team)

/** Indeks pemain dalam `state.players`. */
export const playerIndex = (source: readonly Player[], target: Player) => source.indexOf(target)
