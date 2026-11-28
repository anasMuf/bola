import type { Vec } from '../math'

import { type Attributes, createAttributes } from './attributes'

export type Team = 'home' | 'away'
export type ControlState = 'idle' | 'run' | 'sprint' | 'shield' | 'turn' | 'shadow' | 'press'
export type PlayerState = ControlState | 'aim' | 'tackle' | 'stunned'

/** Tembakan yang menunggu pemain selesai berbalik. */
export type PendingShot = { timeLeft: number; speed: number; target: Vec }

export type Player = {
  team: Team
  attributes: Attributes
  tracking: boolean // sedang mengikuti lawan saat melindungi bola
  position: Vec
  velocity: Vec
  read: Vec // posisi bola menurut bacaan pemain, tertinggal sesuai Anticipation
  facing: number // radian, 0 = ke kanan
  state: PlayerState
  charge: number // 0..1, tenaga tembakan
  charging: boolean
  touchCooldown: number // sesaat setelah menendang
  pending: PendingShot | null
  timer: number // sisa waktu tekel atau jeda
  lock: number // sisa waktu tidak bisa mengontrol bola
  pressTime: number // lama sudah menempel saat press
  energy: number // 0..1
  exhausted: boolean // tenaga habis, belum bisa sprint
  tackleHeld: boolean // agar tekel hanya sekali per tekan
}

export const createPlayer = (
  team: Team,
  position: Vec,
  attributes: Attributes = createAttributes(),
): Player => ({
  team,
  attributes: { ...attributes },
  tracking: false,
  position: { ...position },
  velocity: { x: 0, y: 0 },
  read: { ...position },
  facing: team === 'home' ? 0 : Math.PI,
  state: 'idle',
  charge: 0,
  charging: false,
  touchCooldown: 0,
  pending: null,
  timer: 0,
  lock: 0,
  pressTime: 0,
  energy: 1,
  exhausted: false,
  tackleHeld: false,
})

export const isBusy = ({ state }: Player) =>
  state === 'aim' || state === 'tackle' || state === 'stunned'
