import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import { otherTeam, type Player, type Team } from '../entities/player'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, length, type Vec } from '../math'
import { goalTarget } from '../systems/aim'
import { isAware } from '../systems/awareness'
import { passTarget } from '../systems/pass'

export type AiMemory = {
  input: Input // keputusan terakhir, dipakai sampai keputusan berikutnya
  wait: number
  charge: number // sisa waktu menahan tombol tembak, 0 = tidak menembak
  aim: { up: boolean; down: boolean }
  tackleCooldown: number
  passCooldown: number
  held: number // lama membawa bola, agar tidak langsung mengoper balik
  shield: number
  shieldCooldown: number
  containing: boolean // sedang menahan pembawa bola tanpa merebut
  contained: number // lama menahan
  engage: number // sisa waktu tetap merebut setelah terpicu
  seen: (Vec | null)[] // posisi tiap lawan yang terakhir disadari, diindeks seperti `players`
}

export const createAiMemory = (): AiMemory => ({
  input: { ...NO_INPUT },
  wait: 0,
  charge: 0,
  aim: { up: false, down: false },
  tackleCooldown: 0,
  passCooldown: 0,
  held: 0,
  shield: 0,
  shieldCooldown: 0,
  containing: false,
  contained: 0,
  engage: 0,
  seen: [null, null, null, null],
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

type Known = { player: Player; position: Vec }

/** Posisi lawan yang boleh dipakai AI: yang terakhir disadari, atau posisi awal jika belum. */
const knownOpponents = (state: MatchState, me: Player, memory: AiMemory): Known[] =>
  state.players.flatMap((player, index) =>
    player.team === me.team ? [] : [{ player, position: memory.seen[index] ?? player.position }],
  )

const nearestKnown = (state: MatchState, me: Player, memory: AiMemory): Known => {
  const known = knownOpponents(state, me, memory)
  let best: Known = { player: me, position: me.position }
  let bestGap = Number.POSITIVE_INFINITY
  for (const entry of known) {
    const gap = length(sub(entry.position, me.position))
    if (gap < bestGap) {
      best = entry
      bestGap = gap
    }
  }
  return best
}

const distanceToBall = (state: MatchState, player: Player) =>
  length(sub(state.ball.position, player.position))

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

/** Pemain yang membawa bola: tembak jika jalurnya terbuka, jika tidak lewati lawan. */
const attack = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const stats = statsOf(me.attributes)
  const team = me.team
  const opponent = nearestKnown(state, me, memory).position
  const goal = goalTarget(team, NO_INPUT)
  const forward = unit(sub(goal, me.position))
  const toOpponent = sub(opponent, me.position)
  const gap = length(toOpponent)
  // positif jika lawan berada di antara saya dan gawang
  const ahead = forward.x * toOpponent.x + forward.y * toOpponent.y

  if (length(sub(goal, me.position)) < stats.shootRange) {
    const aim = openLane(state, team, opponent, stats.laneGap)
    if (aim) {
      memory.aim = aim
      memory.charge = cfg.shootCharge
      return { ...steer(forward), shoot: true }
    }
  }

  // oper saat ditekan, atau saat rekan lebih maju
  if (memory.passCooldown === 0) {
    const target = passTarget(state, me, NO_INPUT)
    if (target) {
      const toTarget = sub(target.position, me.position)
      const advance = toTarget.x * forward.x + toTarget.y * forward.y
      const settled = memory.held >= cfg.passSettle
      if (gap < cfg.pressure || (settled && advance > cfg.passAdvance)) {
        memory.passCooldown = cfg.passCooldown
        return { ...steer(toTarget), pass: true }
      }
    }
  }

  if (gap < cfg.pressure && ahead > 0) {
    if (gap < 1.05 && memory.shieldCooldown === 0) {
      memory.shield = cfg.shieldTime
      memory.shieldCooldown = cfg.shieldCooldown
    }
    // lewati di sisi yang berlawanan dengan lawan, pilih sisi yang lebih lapang jika lurus
    const cross = forward.x * toOpponent.y - forward.y * toOpponent.x
    const roomier = (TUNING.pitch.width / 2 - me.position.y) * forward.x
    const side = Math.abs(cross) > 0.2 ? -Math.sign(cross) : Math.sign(roomier) || 1
    const around = { x: forward.x * 0.5 - forward.y * side, y: forward.y * 0.5 + forward.x * side }
    return { ...steer(around), sprint: true, shield: memory.shield > 0 }
  }

  return { ...steer(forward), sprint: gap > 3 || ahead < 0 }
}

/**
 * Nilai sebuah titik untuk menunggu operan: jalur terbuka, longgar, maju, dan dekat dicapai.
 * Off the ball menentukan seberapa besar bobot lawan (jalur dan kelonggaran).
 */
const spotScore = (spot: Vec, me: Player, ball: Vec, forward: Vec, rivals: Known[]) => {
  const { spaceRead } = statsOf(me.attributes)
  let lane = Number.POSITIVE_INFINITY
  let space = Number.POSITIVE_INFINITY
  for (const { position } of rivals) {
    lane = Math.min(lane, distanceToSegment(position, ball, spot))
    space = Math.min(space, length(sub(position, spot)))
  }
  const toSpot = sub(spot, ball)
  const advance = toSpot.x * forward.x + toSpot.y * forward.y
  return (
    (Math.min(lane, 2) * 3 + Math.min(space, 4) * 0.8) * spaceRead +
    advance * 0.4 -
    length(sub(spot, me.position)) * 0.35
  )
}

/** Rekan tanpa bola: cari titik dengan jalur operan paling terbuka. */
const support = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const goal = goalTarget(me.team, NO_INPUT)
  const ball = state.ball.position
  const forward = unit(sub(goal, ball))
  const rivals = knownOpponents(state, me, memory)

  let best: { spot: Vec; score: number } | null = null
  for (const ahead of cfg.supportAhead) {
    for (const side of cfg.supportSide) {
      const spot = {
        x: clamp(ball.x + forward.x * ahead - forward.y * side, 1, TUNING.pitch.length - 1),
        y: clamp(ball.y + forward.y * ahead + forward.x * side, 1, TUNING.pitch.width - 1),
      }
      if (length(sub(spot, ball)) < cfg.supportMinGap) continue
      const score = spotScore(spot, me, ball, forward, rivals)
      if (!best || score > best.score) best = { spot, score }
    }
  }
  if (!best) return { ...NO_INPUT }
  const toSpot = sub(best.spot, me.position)
  if (length(toSpot) < 0.35) return { ...NO_INPUT }
  return { ...steer(toSpot), sprint: length(toSpot) > 2 }
}

const chaseBall = (state: MatchState, me: Player): Input => {
  const { ball } = state
  const gap = distanceToBall(state, me)
  // kejar bola ke perkiraan posisinya sebentar lagi
  const lead = clamp(gap / 8, 0, 0.5)
  const spot = {
    x: ball.position.x + ball.velocity.x * lead,
    y: ball.position.y + ball.velocity.y * lead,
  }
  return { ...steer(sub(spot, me.position)), sprint: gap > 1.5 }
}

/** Pemain satu tim yang bisa menyentuh bola dan paling dekat menurut `measure`. */
const closestMate = (state: MatchState, me: Player, measure: (player: Player) => number) => {
  let best: Player | null = null
  for (const mate of state.players) {
    // yang baru saja menendang belum bisa mengambil bola
    if (mate.team !== me.team || mate.touchCooldown > 0) continue
    if (!best || measure(mate) < measure(best)) best = mate
  }
  return best
}

/** Titik di depan lintasan bola yang paling dekat dengan pemain. */
const meetingPoint = (state: MatchState, player: Player): Vec => {
  const { position, velocity } = state.ball
  const heading = unit(velocity)
  const along = Math.max(
    0,
    (player.position.x - position.x) * heading.x + (player.position.y - position.y) * heading.y,
  )
  return { x: position.x + heading.x * along, y: position.y + heading.y * along }
}

/** Operan tim sendiri: yang paling dekat ke lintasan menjemput, sisanya membuka ruang. */
const receive = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const offLine = (player: Player) => length(sub(meetingPoint(state, player), player.position))
  if (closestMate(state, me, offLine) !== me) return support(state, me, memory)
  const toSpot = sub(meetingPoint(state, me), me.position)
  // sudah di jalur: diam menunggu bola
  if (length(toSpot) < 0.35) return { ...NO_INPUT }
  return { ...steer(toSpot), sprint: length(toSpot) > 1.2 }
}

/**
 * Titik ideal untuk menutup operan ke lawan yang dijaga: di jalur antara bola dan dia,
 * cukup jauh darinya, tanpa menumpuk di pembawa bola.
 */
const lanePoint = (ball: Vec, mark: Vec): Vec => {
  const cfg = TUNING.ai.cover
  const toBall = sub(ball, mark)
  const distance = length(toBall)
  const wanted = clamp(distance * cfg.laneShare, cfg.minFromMark, cfg.maxFromMark)
  const depth = clamp(wanted, 0, Math.max(0, distance - cfg.minFromBall))
  const heading = unit(toBall)
  return { x: mark.x + heading.x * depth, y: mark.y + heading.y * depth }
}

/** Lawan menguasai bola dan tidak ada rekan lain di antara bola dan gawang sendiri. */
const isLastCover = (state: MatchState, me: Player, ownGoal: Vec) => {
  if (!state.possession || state.possession === me.team) return false
  const ball = state.ball.position
  const toGoal = sub(ownGoal, ball)
  return !state.players.some((mate) => {
    if (mate === me || mate.team !== me.team) return false
    const offset = sub(mate.position, ball)
    return offset.x * toGoal.x + offset.y * toGoal.y > 0
  })
}

/** Titik pelapis: di antara bola dan gawang sendiri. */
const dropPoint = (ball: Vec, ownGoal: Vec, wanted: number = TUNING.ai.cover.dropDepth): Vec => {
  const toGoal = sub(ownGoal, ball)
  const heading = unit(toGoal)
  const depth = Math.min(wanted, length(toGoal) * 0.7)
  return { x: ball.x + heading.x * depth, y: ball.y + heading.y * depth }
}

const between = (from: Vec, to: Vec, amount: number): Vec => ({
  x: from.x + (to.x - from.x) * amount,
  y: from.y + (to.y - from.y) * amount,
})

/** Titik cover: di belakang penekan, bergeser ke sisi lawan yang dijaga. */
const coverPoint = (ball: Vec, ownGoal: Vec, mark: Vec): Vec => {
  const cfg = TUNING.ai.cover
  const behind = dropPoint(ball, ownGoal, cfg.coverDepth)
  const heading = unit(sub(ownGoal, ball))
  const across = { x: -heading.y, y: heading.x }
  const toMark = sub(mark, behind)
  const side = clamp(
    (toMark.x * across.x + toMark.y * across.y) * cfg.coverShift,
    -cfg.coverShiftMax,
    cfg.coverShiftMax,
  )
  return { x: behind.x + across.x * side, y: behind.y + across.y * side }
}

/**
 * Rekan yang tidak menekan, mengawasi lawan tanpa bola yang paling dekat ke gawang sendiri.
 * - Cover: lawan itu tidak mengancam, jadi melapisi di belakang penekan.
 * - Balance: lawan itu mengancam, jadi menutup jalur operan ke dia.
 * Jika penekan sudah terlewati, ia mundur ke antara bola dan gawang.
 * Positioning menentukan seberapa tepat posisi itu; rendah cenderung menempel lawan.
 */
const cover = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai.cover
  const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  const carrier = state.controller !== null ? state.players[state.controller] : undefined
  const known = knownOpponents(state, me, memory)
  const candidates = known.filter(({ player }) => player !== carrier)
  const pool = candidates.length > 0 ? candidates : known
  let mark: Known | undefined
  for (const entry of pool) {
    if (!mark) {
      mark = entry
      continue
    }
    const a = length(sub(entry.position, ownGoal))
    const b = length(sub(mark.position, ownGoal))
    if (a < b) mark = entry
  }
  if (!mark) return chaseBall(state, me)

  const skill = statsOf(me.attributes).coverSkill
  if (isLastCover(state, me, ownGoal)) {
    const spot = between(mark.position, dropPoint(state.ball.position, ownGoal), skill)
    const toSpot = sub(spot, me.position)
    if (length(toSpot) < cfg.arrive) return { ...NO_INPUT }
    return { ...steer(toSpot), sprint: true }
  }

  const back = unit(sub(ownGoal, mark.position))
  const loose = {
    x: mark.position.x + back.x * cfg.looseGap,
    y: mark.position.y + back.y * cfg.looseGap,
  }
  const ball = state.ball.position
  const threat = length(sub(mark.position, ownGoal)) < length(sub(ball, ownGoal)) + cfg.threatMargin
  const covering = !threat && state.possession !== null && state.possession !== me.team
  const ideal = covering ? coverPoint(ball, ownGoal, mark.position) : lanePoint(ball, mark.position)
  const spot = between(loose, ideal, skill)
  const toSpot = sub(spot, me.position)
  if (length(toSpot) < cfg.arrive) return { ...NO_INPUT }
  return { ...steer(toSpot), sprint: length(toSpot) > 1.5 }
}

/** Pemain berada di antara bola dan gawang sendiri. */
const isGoalSide = (player: Player, ball: Vec, ownGoal: Vec) => {
  const offset = sub(player.position, ball)
  const toGoal = sub(ownGoal, ball)
  return offset.x * toGoal.x + offset.y * toGoal.y > 0
}

/** Saatnya merebut: ada celah, bahaya, atau kesabaran habis. Selain itu tahan dulu. */
const shouldEngage = (state: MatchState, me: Player, carrier: Player, memory: AiMemory) => {
  const cfg = TUNING.ai.press
  const ball = state.ball.position
  const gap = length(sub(ball, me.position))
  const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  if (length(sub(ownGoal, ball)) < cfg.dangerDistance) return true
  if (gap > cfg.engageRange) return false
  if (gap < cfg.reach) return true
  if (length(sub(ball, carrier.position)) > cfg.looseTouch) return true

  const toGoal = unit(sub(ownGoal, carrier.position))
  const aligned = Math.cos(carrier.facing) * toGoal.x + Math.sin(carrier.facing) * toGoal.y
  if (aligned < Math.cos((cfg.backTurned * Math.PI) / 180)) return true

  const supported = state.players.some(
    (mate) =>
      mate !== me &&
      mate.team === me.team &&
      isGoalSide(mate, ball, ownGoal) &&
      length(sub(ball, mate.position)) < cfg.supportDistance,
  )
  // Decision tinggi lebih sabar menunggu pemicu; dengan pelapis, kesabaran separuhnya
  const patience = statsOf(me.attributes).pressPatience * (supported ? 0.5 : 1)
  return memory.contained >= patience
}

const defend = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const ball = state.ball.position

  memory.containing = false
  // hanya satu yang menekan: yang terdekat, dengan keutamaan bagi yang di sisi gawang
  const myGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  const nearest = closestMate(
    state,
    me,
    (player) =>
      distanceToBall(state, player) +
      (state.possession && !isGoalSide(player, ball, myGoal) ? cfg.press.goalSideBonus : 0),
  )

  // menunggu restart: tim yang berhak mengambil bola, lawannya menjaga
  if (state.restartTeam) {
    if (state.restartTeam !== me.team) return cover(state, me, memory)
    return nearest === me ? chaseBall(state, me) : support(state, me, memory)
  }
  if (state.passTeam === me.team) return receive(state, me, memory)

  // bola lepas: yang terdekat mengejar, rekannya menjaga
  if (!state.possession) {
    return nearest === me ? chaseBall(state, me) : cover(state, me, memory)
  }
  if (nearest !== me) return cover(state, me, memory)

  const rival = nearestKnown(state, me, memory)
  const opponent = { team: rival.player.team, position: rival.position }
  const stats = statsOf(me.attributes)
  const toBall = sub(ball, me.position)
  const gap = length(toBall)
  const owns = state.possession === opponent.team

  const carrier = state.controller !== null ? state.players[state.controller] : undefined
  if (owns && carrier && carrier.team !== me.team) {
    if (shouldEngage(state, me, carrier, memory)) memory.engage = cfg.press.commit
    if (memory.engage === 0) {
      const side = isGoalSide(me, ball, myGoal)
      memory.containing = gap < cfg.press.engageRange
      // sudah di posisi: bayangi sambil menunggu
      if (side && gap < cfg.press.engageRange) return { ...NO_INPUT, defend: true }
      const back = unit(sub(myGoal, ball))
      const depth = TUNING.defend.shadowDistance
      const spot = { x: ball.x + back.x * depth, y: ball.y + back.y * depth }
      const toSpot = sub(spot, me.position)
      return { ...steer(toSpot), sprint: length(toSpot) > 1.5 }
    }
  }

  const blocked =
    distanceToSegment(opponent.position, me.position, ball) < TUNING.player.radius * 0.85

  const worthIt = !blocked || stats.tacklesBlindly
  // bola yang sedang kabur cepat sulit dijangkau: tunggu terbuka daripada menerjang.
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

  const behind = (me.position.x - ball.x) * (goalTarget(rival.player.team, NO_INPUT).x - ball.x) > 0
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

  return chaseBall(state, me)
}

/**
 * AI hanya menghasilkan input tombol, jadi tunduk pada fisika yang sama dengan manusia.
 * Mengembalikan memori baru tanpa mengubah yang lama.
 */
export const think = (state: MatchState, playerIndex: number, previous: AiMemory, dt: number) => {
  if (state.pause > 0) return { input: { ...NO_INPUT }, memory: createAiMemory() }

  const memory: AiMemory = {
    ...previous,
    seen: [...previous.seen],
    wait: previous.wait - dt,
    tackleCooldown: Math.max(0, previous.tackleCooldown - dt),
    passCooldown: Math.max(0, previous.passCooldown - dt),
    shield: Math.max(0, previous.shield - dt),
    shieldCooldown: Math.max(0, previous.shieldCooldown - dt),
    contained: previous.containing ? previous.contained + dt : 0,
    engage: Math.max(0, previous.engage - dt),
  }

  const me = state.players[playerIndex]
  if (!me) return { input: { ...NO_INPUT }, memory }
  memory.held = state.controller === playerIndex ? previous.held + dt : 0

  if (memory.charge > 0) {
    memory.charge = Math.max(0, memory.charge - dt)
    // tombol tembak dilepas bersama arah bidikan
    const input = memory.charge > 0 ? memory.input : { ...NO_INPUT, ...memory.aim, shoot: false }
    memory.input = input
    return { input, memory }
  }

  if (memory.wait <= 0) {
    memory.wait = statsOf(me.attributes).reaction
    // ingat posisi lawan yang sedang disadari; yang lain tetap di posisi terakhir
    for (const [index, rival] of state.players.entries()) {
      if (rival.team === me.team) continue
      if (!memory.seen[index] || isAware(me, rival.position))
        memory.seen[index] = { ...rival.position }
    }

    if (state.possession === me.team) {
      memory.containing = false
      memory.engage = 0
      const carrying = state.controller !== null && state.players[state.controller] === me
      if (carrying) {
        memory.input = attack(state, me, memory)
      } else if (state.controller === null) {
        // bola lepas dari pembawa: rekan terdekat mengambil, sisanya membuka ruang
        const mates = state.players.filter((player) => player.team === me.team)
        const nearestMate = mates.reduce(
          (best, mate) => (distanceToBall(state, mate) < distanceToBall(state, best) ? mate : best),
          me,
        )
        memory.input = nearestMate === me ? chaseBall(state, me) : support(state, me, memory)
      } else {
        memory.input = support(state, me, memory)
      }
    } else {
      memory.input = defend(state, me, memory)
    }
  }
  // AI yang cermat menyimpan sebagian tenaganya
  const tired = me.energy < statsOf(me.attributes).staminaReserve
  return { input: tired ? { ...memory.input, sprint: false } : memory.input, memory }
}
