import type { Vec } from '../math'

import { type Attributes, createAttributes } from './attributes'

export type Team = 'home' | 'away'
export const otherTeam = (team: Team): Team => (team === 'home' ? 'away' : 'home')
export type Slot = number // urutan dalam tim, mulai dari 0
export type ControlState = 'idle' | 'run' | 'sprint' | 'shield' | 'turn' | 'shadow' | 'press'
export type PlayerState = ControlState | 'aim' | 'tackle' | 'stunned'

/** Tembakan yang menunggu pemain selesai berbalik. */
export type PendingShot = {
  timeLeft: number
  speed: number
  target: Vec
  charge: number // 0..1, muatan tenaga saat dilepas
  stance: number // 0..1, sudut badan terhadap sasaran saat dilepas
}

export type Player = {
  team: Team
  slot: Slot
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
  passHeld: boolean // agar operan hanya sekali per tekan
  skillHeld: boolean // agar tipuan hanya sekali per tekan
  skillTime: number // sisa waktu mengelak: tekel dan press lawan tidak bisa merebut bola
  skillCooldown: number // jeda sebelum bisa menipu lagi
}

export const createPlayer = (
  team: Team,
  slot: Slot,
  position: Vec,
  attributes: Attributes = createAttributes(),
): Player => ({
  team,
  slot,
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
  passHeld: false,
  skillHeld: false,
  skillTime: 0,
  skillCooldown: 0,
})

export const isBusy = ({ state }: Player) =>
  state === 'aim' || state === 'tackle' || state === 'stunned'
