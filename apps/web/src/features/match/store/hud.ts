import type { PlayerState, Team } from '@bola/engine'
import { atom } from 'jotai'

/** ai: lawan AI, watch: AI lawan AI, humans: dua manusia */
export type Mode = 'ai' | 'watch' | 'humans'

export type Hud = {
  home: number
  away: number
  seconds: number
  homeSlot: number // pemain biru yang dikendalikan atau ditampilkan
  awaySlot: number
  homeState: PlayerState
  awayState: PlayerState
  goal: boolean
  mode: Mode
  possession: Team | null
  homeEnergy: number
  awayEnergy: number
  paused: boolean
}

export const initialHud: Hud = {
  home: 0,
  away: 0,
  seconds: 0,
  homeSlot: 0,
  awaySlot: 0,
  homeState: 'idle',
  awayState: 'idle',
  goal: false,
  mode: 'ai',
  possession: null,
  homeEnergy: 100,
  awayEnergy: 100,
  paused: false,
}

export const hudAtom = atom<Hud>(initialHud)

/** Tim yang memegang bola saat kickoff pertama. */
export const startingTeamAtom = atom<Team>('home')
