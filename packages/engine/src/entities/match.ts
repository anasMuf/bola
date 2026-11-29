import { TUNING } from '../config/tuning'
import { type Attributes, createAttributes } from './attributes'
import { type Ball, createBall } from './ball'
import { createPlayer, type Player, type Team } from './player'

export type MatchState = {
  players: [Player, Player, Player, Player] // [home 0, home 1, away 0, away 1]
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

export type Lineup = [
  [Attributes, Attributes], // home 0, home 1
  [Attributes, Attributes], // away 0, away 1
]

export const defaultLineup = (): Lineup => [
  [createAttributes(), createAttributes()],
  [createAttributes(), createAttributes()],
]

export const kickoff = (
  [[home0, home1], [away0, away1]]: Lineup,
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
  const homeFirst = createPlayer('home', 0, { x: length * 0.3, y: width / 2 }, home0)
  const homeSecond = createPlayer('home', 1, { x: length * 0.4, y: width * 0.68 }, home1)
  const awayFirst = createPlayer('away', 0, { x: length * 0.7, y: width / 2 }, away0)
  const awaySecond = createPlayer('away', 1, { x: length * 0.6, y: width * 0.32 }, away1)
  // tim yang memulai langsung memegang bola di depannya; tanpa pilihan, bola di tengah
  const starter = startingTeam === 'home' ? homeFirst : startingTeam === 'away' ? awayFirst : null
  const controller = startingTeam === 'home' ? 0 : startingTeam === 'away' ? 2 : null
  return {
    players: [homeFirst, homeSecond, awayFirst, awaySecond],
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
  players: [
    clonePlayer(players[0]),
    clonePlayer(players[1]),
    clonePlayer(players[2]),
    clonePlayer(players[3]),
  ],
  ball: { position: { ...ball.position }, velocity: { ...ball.velocity } },
})

/** Pemain satu tim, urut slot. */
export const teamPlayers = (state: MatchState, team: Team): Player[] =>
  state.players.filter((player) => player.team === team)

/** Indeks pemain dalam `state.players`. */
export const playerIndex = (source: readonly Player[], target: Player) => source.indexOf(target)
