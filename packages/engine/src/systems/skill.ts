import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Player } from '../entities/player'
import type { EventLog } from '../events'
import type { Input } from '../input'
import { clamp, length } from '../math'
import { releaseBall } from './possession'
import { nextNoise } from './rng'
import { spendSkill } from './stamina'

/**
 * Tipuan: pembawa bola bergeser ke samping dan selama sesaat bola tak bisa direbut (tekel
 * dan press lawan lewat begitu saja). Flair menentukan lamanya, jaraknya, dan peluang
 * gagal: tipuan yang gagal membuat bola terlepas dari kaki.
 */
export const trySkill = (
  match: MatchState,
  player: Player,
  opponent: Player,
  input: Input,
  log?: EventLog,
): boolean => {
  if (match.controller === null || match.players[match.controller] !== player) return false
  if (player.skillCooldown > 0 || player.skillTime > 0) return false

  const stats = statsOf(player.attributes)
  player.skillCooldown = TUNING.skill.cooldown
  spendSkill(player)

  const keys = {
    x: Number(input.right) - Number(input.left),
    y: Number(input.down) - Number(input.up),
  }
  const toRival = {
    x: opponent.position.x - player.position.x,
    y: opponent.position.y - player.position.y,
  }
  // tanpa arah: menyamping dari lawan, ke sisi yang lebih lapang
  const side = (TUNING.pitch.width / 2 - player.position.y) * toRival.x >= 0 ? 1 : -1
  const raw = length(keys) > 0 ? keys : { x: -toRival.y * side, y: toRival.x * side }
  const size = length(raw) || 1
  const dir = { x: raw.x / size, y: raw.y / size }

  const botched = (nextNoise(match) + 1) / 2 < stats.skillBotch
  log?.push({ type: 'tipuan', by: match.players.indexOf(player), bersih: !botched })
  if (botched) {
    match.ball.velocity = {
      x: Math.cos(player.facing) * TUNING.skill.botchSpeed,
      y: Math.sin(player.facing) * TUNING.skill.botchSpeed,
    }
    player.lock = TUNING.skill.unlock
    match.lastTouch = player.team
    releaseBall(match)
    return true
  }

  const move = { x: dir.x * stats.skillDodge, y: dir.y * stats.skillDodge }
  const shifted = {
    x: clamp(player.position.x + move.x, 0.5, TUNING.pitch.length - 0.5),
    y: clamp(player.position.y + move.y, 0.5, TUNING.pitch.width - 0.5),
  }
  const done = { x: shifted.x - player.position.x, y: shifted.y - player.position.y }
  player.position = shifted
  match.ball.position = {
    x: match.ball.position.x + done.x,
    y: match.ball.position.y + done.y,
  }
  player.skillTime = stats.skillWindow
  return true
}
