import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { Player } from '../entities/player'
import { clamp, length } from '../math'

const drain = (player: Player, amount: number) => {
  player.energy = clamp(player.energy - amount, 0, 1)
  if (player.energy === 0) player.exhausted = true
}

/** Sprint dan press menguras tenaga, aktivitas lain memulihkannya. */
export const updateStamina = (player: Player, dt: number) => {
  const cfg = TUNING.stamina
  const stats = statsOf(player.attributes)
  const sprinting =
    (player.state === 'sprint' || player.state === 'press') &&
    length(player.velocity) > TUNING.player.runSpeed * 0.5

  if (sprinting) drain(player, dt / stats.sprintDuration)
  else if (player.state !== 'tackle') {
    const rate = player.state === 'idle' ? cfg.restRecovery : cfg.activeRecovery
    player.energy = clamp(player.energy + rate * stats.recovery * dt, 0, 1)
  }
  if (player.energy >= cfg.recoverThreshold) player.exhausted = false
}

export const spendTackle = (player: Player) => drain(player, TUNING.stamina.tackleCost)
export const spendSkill = (player: Player) => drain(player, TUNING.skill.cost)

/** Pengali galat operan dan tembakan: lelah membuat kaki kurang terkendali. */
export const fatigueError = ({ energy }: Player) => {
  const { tiredBelow, tiredError } = TUNING.stamina
  return 1 + tiredError * (1 - clamp(energy / tiredBelow, 0, 1))
}

/** Pengali jeda setelah tekel gagal. */
export const fatigueStun = ({ energy }: Player) => {
  const { tiredBelow, tiredStun } = TUNING.stamina
  return 1 + tiredStun * (1 - clamp(energy / tiredBelow, 0, 1))
}

/** Pengali kecepatan saat tenaga menipis. */
export const fatigueFactor = ({ energy }: Player) => {
  const { tiredBelow, tiredSpeed } = TUNING.stamina
  return tiredSpeed + (1 - tiredSpeed) * clamp(energy / tiredBelow, 0, 1)
}
