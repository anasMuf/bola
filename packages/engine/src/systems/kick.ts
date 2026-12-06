import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Player } from '../entities/player'
import { clamp, length, lerp, type Vec } from '../math'

const radians = (degrees: number) => (degrees * Math.PI) / 180

export type KickKind = 'tembak' | 'operan'

/** Selisih sudut badan terhadap arah tendangan, 0 (searah) sampai 1 (membelakangi). */
export const stanceOf = (facing: number, wanted: number) =>
  Math.abs(Math.atan2(Math.sin(wanted - facing), Math.cos(wanted - facing))) / Math.PI

/** Pengali tenaga akibat sudut badan: menendang ke arah yang tidak dihadap melemahkan bola. */
export const stancePower = (kind: KickKind, stance: number) =>
  lerp(1, 1 - TUNING.kick.stancePenalty[kind], stance)

/** Pengali tenaga akibat lelah. */
export const fatiguePower = ({ energy }: Player) => {
  const { tiredBelow } = TUNING.stamina
  return lerp(TUNING.kick.tiredPower, 1, clamp(energy / tiredBelow, 0, 1))
}

/** Bagian kecepatan pemain searah tendangan: berlari ke arah bola menambah tenaga, berlawanan mengurangi. */
export const carryAlong = (player: Player, direction: Vec) =>
  (player.velocity.x * direction.x + player.velocity.y * direction.y) * TUNING.kick.carry

/** Seberapa cepat pemain berlari (0 diam, 1 sprint penuh). */
const runningness = (player: Player) =>
  clamp(length(player.velocity) / TUNING.player.sprintSpeed, 0, 1)

/**
 * Simpangan sudut (radian) dari berbagai sumber: teknik dasar, tekanan lawan (Composure),
 * sudut badan, berlari (Agility), dan, pada tembakan, tenaga yang besar. Sumber yang
 * saling lepas digabung secara kuadrat.
 */
export const kickSpread = (
  player: Player,
  kind: KickKind,
  base: number,
  pressure: number,
  stance: number,
  power = 0,
) => {
  const stats = statsOf(player.attributes)
  const cfg = TUNING.kick
  const technique = kind === 'tembak' ? stats.technique : stats.passTechnique
  const parts = [
    base,
    stats.pressureError * pressure,
    radians(cfg.stanceError) * stance * technique,
    radians(cfg.runError) * runningness(player) * stats.balance,
    kind === 'tembak' ? radians(cfg.powerError) * power * power * technique : 0,
  ]
  return Math.hypot(...parts)
}

/** Kecepatan awal bola agar operan sejauh `distance` tiba dengan bobot yang pas. */
export const neededPassSpeed = (distance: number) => {
  const { basePace, pacePerMeter, minPace, maxPace, minSpeed } = TUNING.pass
  const pace = clamp(basePace + pacePerMeter * distance, minPace, maxPace)
  // jarak = v0 t - f t^2 / 2 dengan t = jarak / pace
  const speed = pace + (TUNING.ball.friction * distance) / (2 * pace)
  return Math.max(minSpeed, speed)
}

/** Kecepatan awal tertinggi operan seorang pemain. */
export const passCap = (player: Player) =>
  TUNING.pass.maxSpeed * statsOf(player.attributes).passPower

/** Kecepatan operan yang bisa dicapai: bobot ideal, tetapi tidak melebihi tenaga pengoper. */
export const passSpeed = (distance: number, power = 1) =>
  Math.min(neededPassSpeed(distance), TUNING.pass.maxSpeed * power)
