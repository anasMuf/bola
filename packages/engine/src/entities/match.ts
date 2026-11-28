import { TUNING } from '../config/tuning'
import { type Attributes, createAttributes } from './attributes'
import { type Ball, createBall } from './ball'
import { createPlayer, type Player, type Team } from './player'

export type MatchState = {
  players: [Player, Player] // [home, away]
  ball: Ball
  controller: Team | null // pemain yang sedang menyentuh dan mengarahkan bola
  possession: Team | null // tim yang sedang menyerang, null = bola lepas
  looseTime: number // lama bola di luar jangkauan pemegangnya
  score: Record<Team, number>
  time: number
  pause: number // sisa jeda setelah gol
  seed: number // sumber acak yang bisa diulang, untuk melencengnya tembakan
}

export type Lineup = [Attributes, Attributes]

export const kickoff = ([home, away]: Lineup): Pick<
  MatchState,
  'players' | 'ball' | 'controller' | 'possession' | 'looseTime'
> => {
  const { length, width } = TUNING.pitch
  return {
    players: [
      createPlayer('home', { x: length * 0.3, y: width / 2 }, home),
      createPlayer('away', { x: length * 0.7, y: width / 2 }, away),
    ],
    ball: createBall({ x: length / 2, y: width / 2 }),
    controller: null,
    possession: null,
    looseTime: 0,
  }
}

export const createMatch = (
  lineup: Lineup = [createAttributes(), createAttributes()],
  seed = 1,
): MatchState => ({
  seed,
  ...kickoff(lineup),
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
  players: [clonePlayer(players[0]), clonePlayer(players[1])],
  ball: { position: { ...ball.position }, velocity: { ...ball.velocity } },
})
