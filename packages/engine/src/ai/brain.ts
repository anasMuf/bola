import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import type { Team } from '../entities/player'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, length, type Vec } from '../math'
import { goalTarget } from '../systems/aim'
import { isAware } from '../systems/awareness'

export type AiMemory = {
  input: Input // keputusan terakhir, dipakai sampai keputusan berikutnya
  wait: number
  charge: number // sisa waktu menahan tombol tembak, 0 = tidak menembak
  aim: { up: boolean; down: boolean }
  tackleCooldown: number
  shield: number
  shieldCooldown: number
  seen: Vec | null // posisi lawan yang terakhir disadari
}

export const createAiMemory = (): AiMemory => ({
  input: { ...NO_INPUT },
  wait: 0,
  charge: 0,
  aim: { up: false, down: false },
  tackleCooldown: 0,
  shield: 0,
  shieldCooldown: 0,
  seen: null,
})

const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
const unit = (v: Vec): Vec => {
  const size = length(v) || 1
  return { x: v.x / size, y: v.y / size }
}

/** Ubah arah bebas menjadi kombinasi 8 arah, sama seperti pemain manusia. */
const steer = (direction: Vec): Input => {
  const { x, y } = unit(direction)
  return { ...NO_INPUT, left: x < -0.38, right: x > 0.38, up: y < -0.38, down: y > 0.38 }
}

/** Sisi gawang yang jalurnya paling bebas, atau null jika semua tertutup. */
const openLane = (state: MatchState, team: Team, opponent: Vec, laneGap: number) => {
  const options = [
    { up: false, down: false },
    { up: true, down: false },
    { up: false, down: true },
  ]
  let best: { aim: (typeof options)[number]; gap: number } | null = null
  for (const aim of options) {
    const target = goalTarget(team, { ...NO_INPUT, ...aim })
    const gap = distanceToSegment(opponent, state.ball.position, target)
    if (gap > laneGap && (!best || gap > best.gap)) best = { aim, gap }
  }
  return best?.aim ?? null
}

const attack = (state: MatchState, team: Team, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const index = team === 'home' ? 0 : 1
  const me = state.players[index].position
  const stats = statsOf(state.players[index].attributes)
  const opponent = memory.seen ?? me
  const goal = goalTarget(team, NO_INPUT)
  const forward = unit(sub(goal, me))
  const toOpponent = sub(opponent, me)
  const gap = length(toOpponent)
  // positif jika lawan berada di antara saya dan gawang
  const ahead = forward.x * toOpponent.x + forward.y * toOpponent.y

  if (length(sub(goal, me)) < stats.shootRange) {
    const aim = openLane(state, team, opponent, stats.laneGap)
    if (aim) {
      memory.aim = aim
      memory.charge = cfg.shootCharge
      return { ...steer(forward), shoot: true }
    }
  }

  if (gap < cfg.pressure && ahead > 0) {
    if (gap < 1.05 && memory.shieldCooldown === 0) {
      memory.shield = cfg.shieldTime
      memory.shieldCooldown = cfg.shieldCooldown
    }
    // lewati di sisi yang berlawanan dengan lawan, pilih sisi yang lebih lapang jika lurus
    const cross = forward.x * toOpponent.y - forward.y * toOpponent.x
    const roomier = (TUNING.pitch.width / 2 - me.y) * forward.x
    const side = Math.abs(cross) > 0.2 ? -Math.sign(cross) : Math.sign(roomier) || 1
    const around = { x: forward.x * 0.5 - forward.y * side, y: forward.y * 0.5 + forward.x * side }
    return { ...steer(around), sprint: true, shield: memory.shield > 0 }
  }

  return { ...steer(forward), sprint: gap > 3 || ahead < 0 }
}

const defend = (state: MatchState, team: Team, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const index = team === 'home' ? 0 : 1
  const me = state.players[index]
  const rival = state.players[1 - index] ?? me
  // AI hanya tahu posisi lawan yang terakhir disadarinya
  const opponent = { team: rival.team, position: memory.seen ?? rival.position }
  const stats = statsOf(me.attributes)
  const ball = state.ball.position
  const toBall = sub(ball, me.position)
  const gap = length(toBall)
  const owns = state.possession === opponent.team

  const blocked =
    distanceToSegment(opponent.position, me.position, ball) < TUNING.player.radius * 0.85

  const worthIt = !blocked || stats.tacklesBlindly
  // bola yang sedang kabur cepat sulit dijangkau: tunggu terbuka daripada menerjang.
  // Tanpa ini AI yang bereaksi cepat justru lebih sering menekel sia-sia lalu terhukum.
  const ballSpeed = length(state.ball.velocity)
  const towardMe =
    (me.position.x - ball.x) * state.ball.velocity.x +
      (me.position.y - ball.y) * state.ball.velocity.y >
    0
  const reachable = ballSpeed < cfg.tackleBallSpeed || towardMe
  if (owns && gap < stats.tackleRange && worthIt && reachable && memory.tackleCooldown === 0) {
    memory.tackleCooldown = cfg.tackleCooldown
    return { ...steer(toBall), tackle: true }
  }

  const behind = (me.position.x - ball.x) * (goalTarget(rival.team, NO_INPUT).x - ball.x) > 0
  // dekat dan terbuka: press, agak jauh di posisi bagus: bayangi sambil menunggu
  if (owns && !blocked && gap < 1.5) return { ...NO_INPUT, defend: true, sprint: true }
  if (owns && !blocked && behind && gap < 2.6 && memory.tackleCooldown > 0) {
    return { ...NO_INPUT, defend: true }
  }

  if (owns && blocked) {
    // memutar mencari sudut yang tidak terhalang badan
    const away = unit(sub(me.position, opponent.position))
    const side = unit(sub(ball, opponent.position))
    const turn = Math.sign(away.x * side.y - away.y * side.x) || 1
    const next = { x: away.x - away.y * turn, y: away.y + away.x * turn }
    const spot = { x: opponent.position.x + next.x, y: opponent.position.y + next.y }
    return steer(sub(spot, me.position))
  }

  const ownGoal = goalTarget(opponent.team, NO_INPUT)
  const goalSide =
    (me.position.x - ball.x) * (ownGoal.x - ball.x) +
      (me.position.y - ball.y) * (ownGoal.y - ball.y) >
    0

  if (owns && (!goalSide || gap > 2.2)) {
    // lari ke titik di antara bola dan gawang sendiri
    const back = unit(sub(ownGoal, ball))
    const depth = goalSide ? 1.1 : 2
    const spot = { x: ball.x + back.x * depth, y: ball.y + back.y * depth }
    const toSpot = sub(spot, me.position)
    return { ...steer(toSpot), sprint: length(toSpot) > 0.8 }
  }

  // kejar bola ke perkiraan posisinya sebentar lagi
  const lead = clamp(gap / 8, 0, 0.5)
  const spot = {
    x: ball.x + state.ball.velocity.x * lead,
    y: ball.y + state.ball.velocity.y * lead,
  }
  return { ...steer(sub(spot, me.position)), sprint: gap > 1.5 }
}

/**
 * AI hanya menghasilkan input tombol, jadi tunduk pada fisika yang sama dengan manusia.
 * Mengembalikan memori baru tanpa mengubah yang lama.
 */
export const think = (state: MatchState, team: Team, previous: AiMemory, dt: number) => {
  if (state.pause > 0) return { input: { ...NO_INPUT }, memory: createAiMemory() }

  const memory: AiMemory = {
    ...previous,
    wait: previous.wait - dt,
    tackleCooldown: Math.max(0, previous.tackleCooldown - dt),
    shield: Math.max(0, previous.shield - dt),
    shieldCooldown: Math.max(0, previous.shieldCooldown - dt),
  }

  if (memory.charge > 0) {
    memory.charge = Math.max(0, memory.charge - dt)
    // tombol tembak dilepas bersama arah bidikan
    const input = memory.charge > 0 ? memory.input : { ...NO_INPUT, ...memory.aim, shoot: false }
    memory.input = input
    return { input, memory }
  }

  if (memory.wait <= 0) {
    const index = team === 'home' ? 0 : 1
    const me = state.players[index]
    const rival = state.players[1 - index] ?? me
    memory.wait = statsOf(me.attributes).reaction
    if (!memory.seen || isAware(me, rival.position)) memory.seen = { ...rival.position }
    memory.input =
      state.possession === team ? attack(state, team, memory) : defend(state, team, memory)
  }
  // AI yang cermat menyimpan sebagian tenaganya
  const me = state.players[team === 'home' ? 0 : 1]
  const tired = me.energy < statsOf(me.attributes).staminaReserve
  return { input: tired ? { ...memory.input, sprint: false } : memory.input, memory }
}
