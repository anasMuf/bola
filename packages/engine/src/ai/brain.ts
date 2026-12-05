import { statsOf } from '../config/stats'
import { TUNING } from '../config/tuning'
import type { MatchState } from '../entities/match'
import { otherTeam, type Player, type Team } from '../entities/player'
import { type Input, NO_INPUT } from '../input'
import { clamp, distanceToSegment, length, type Vec } from '../math'
import { goalTarget } from '../systems/aim'
import { isAware } from '../systems/awareness'
import { isRunningForward, passTarget } from '../systems/pass'
import { steer, sub, unit } from './shared'
import { followPlan, planSupport, type SupportPlan } from './support'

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
  engage: number // sisa waktu tetap merebut setelah terpicu
  plan: SupportPlan | null // rencana gerak tanpa bola saat tim menyerang
  seen: (Vec | null)[] // posisi tiap lawan yang terakhir disadari, diindeks seperti `players`
  urgent: boolean // keadaan mendesak: sprint boleh meski tenaga menipis
  hadBall: boolean // timnya memegang bola pada keputusan sebelumnya
  winded: boolean // berhenti sprint karena lelah sampai tenaga pulih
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
  engage: 0,
  plan: null,
  seen: [null, null, null, null],
  urgent: false,
  hadBall: false,
  winded: false,
})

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
    // rekan yang berlari ke depan dioper ke ruang (through ball), selain itu ke kaki
    const runner = passTarget(state, me, { ...NO_INPUT, through: true })
    const through = runner !== null && isRunningForward(runner, me)
    const target = through ? runner : passTarget(state, me, NO_INPUT)
    if (target) {
      const toTarget = sub(target.position, me.position)
      const advance = toTarget.x * forward.x + toTarget.y * forward.y
      const settled = memory.held >= cfg.passSettle
      if (gap < cfg.pressure || (settled && advance > cfg.passAdvance)) {
        memory.passCooldown = cfg.passCooldown
        return { ...steer(toTarget), pass: !through, through }
      }
    }
  }

  if (gap < cfg.pressure && ahead > 0) {
    if (gap < 1.05 && memory.shieldCooldown === 0) {
      memory.shield = cfg.shieldTime
      memory.shieldCooldown = cfg.shieldCooldown
    }
    // pemain yang berani menipu lawan yang menekan dari depan
    if (
      stats.skillDaring >= cfg.skillMinFlair &&
      gap < cfg.skillGap &&
      me.skillCooldown === 0 &&
      me.energy > cfg.tackleMinEnergy
    )
      return { ...steer(forward), skill: true }
    // lewati di sisi yang berlawanan dengan lawan, pilih sisi yang lebih lapang jika lurus
    const cross = forward.x * toOpponent.y - forward.y * toOpponent.x
    const roomier = (TUNING.pitch.width / 2 - me.position.y) * forward.x
    const side = Math.abs(cross) > 0.2 ? -Math.sign(cross) : Math.sign(roomier) || 1
    const around = { x: forward.x * 0.5 - forward.y * side, y: forward.y * 0.5 + forward.x * side }
    return { ...steer(around), sprint: true, shield: memory.shield > 0 }
  }

  return { ...steer(forward), sprint: gap > 3 || ahead < 0 }
}

/** Rekan tanpa bola: pegang rencana ruang, lalu bergerak sesuai niatnya. */
const support = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const rivals = knownOpponents(state, me, memory).map((entry) => entry.position)
  memory.plan = planSupport(state, me, rivals, memory.plan)
  return memory.plan ? followPlan(state, me, rivals, memory.plan) : { ...NO_INPUT }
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
/**
 * Titik pertama di jalur bola yang bisa dicapai pemain sebelum bola lewat; jika tidak ada,
 * titik jalur terdekat. Untuk terobosan, titik ini ada di ruang di depan penerima.
 */
const runOntoPoint = (state: MatchState, player: Player): Vec => {
  const { position, velocity } = state.ball
  const speed = length(velocity)
  if (speed < 0.5) return meetingPoint(state, player)
  const heading = unit(velocity)
  const reach = (speed * speed) / (2 * TUNING.ball.friction)
  for (let along = 0.5; along <= reach; along += 0.5) {
    const point = { x: position.x + heading.x * along, y: position.y + heading.y * along }
    if (length(sub(point, player.position)) / TUNING.player.sprintSpeed <= along / speed)
      return point
  }
  return meetingPoint(state, player)
}

const receive = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const offLine = (player: Player) => length(sub(runOntoPoint(state, player), player.position))
  if (closestMate(state, me, offLine) !== me) return support(state, me, memory)
  const toSpot = sub(runOntoPoint(state, me), me.position)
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

/** Lawan tanpa bola yang paling dekat ke gawang sendiri. */
const markOf = (state: MatchState, me: Player, memory: AiMemory, ownGoal: Vec) => {
  const carrier = state.controller !== null ? state.players[state.controller] : undefined
  const known = knownOpponents(state, me, memory)
  const candidates = known.filter(({ player }) => player !== carrier)
  const pool = candidates.length > 0 ? candidates : known
  let mark: Known | undefined
  for (const entry of pool) {
    if (!mark || length(sub(entry.position, ownGoal)) < length(sub(mark.position, ownGoal)))
      mark = entry
  }
  return mark
}

/** Gerak ke posisi bertahan: jalan biasa untuk hemat tenaga, sprint hanya jika diminta. */
const moveTo = (me: Player, spot: Vec, arrive: number, sprint = false): Input => {
  const toSpot = sub(spot, me.position)
  if (length(toSpot) < arrive) return { ...NO_INPUT }
  return { ...steer(toSpot), sprint }
}

/**
 * Posisi di antara kebiasaan buruk (menempel lawan) dan posisi ideal, menurut Positioning.
 * Lawan yang masih di depan bola tidak ditempel: bentuk tetap dipegang.
 */
const positioned = (me: Player, mark: Vec, ball: Vec, ownGoal: Vec, ideal: Vec) => {
  if (Math.abs(mark.x - ownGoal.x) >= Math.abs(ball.x - ownGoal.x)) return ideal
  const back = unit(sub(ownGoal, mark))
  const gap = TUNING.ai.cover.looseGap
  const loose = { x: mark.x + back.x * gap, y: mark.y + back.y * gap }
  return between(loose, ideal, statsOf(me.attributes).coverSkill)
}

/** Satu-satunya pemain di sisi gawang: mundur ke antara bola dan gawang. */
const lastCover = (state: MatchState, me: Player, memory: AiMemory, ownGoal: Vec): Input => {
  const mark = markOf(state, me, memory, ownGoal)
  const drop = dropPoint(state.ball.position, ownGoal)
  const spot = mark ? between(mark.position, drop, statsOf(me.attributes).coverSkill) : drop
  return moveTo(me, spot, TUNING.ai.cover.arrive, true)
}

/**
 * Blok: dua pemain segaris di sisi gawang dari bola, jarak dijaga, bergeser mengikuti bola.
 * Pemain di sisi lawan tanpa bola bergeser ke jalur operannya; jika lawan itu sudah di
 * belakang garis, ia turun ke jalur tersebut.
 */
const block = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai.block
  const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  const ball = state.ball.position
  const inward = ownGoal.x < TUNING.pitch.length / 2 ? 1 : -1
  const ballDepth = Math.abs(ball.x - ownGoal.x)
  const lineDepth = Math.max(ballDepth - cfg.depth, Math.min(cfg.minLine, ballDepth * 0.5))
  const lineX = ownGoal.x + inward * lineDepth
  const centre = ownGoal.y + (ball.y - ownGoal.y) * cfg.shift

  // bagi lebar blok di antara semua pemain bertahan, urut dari atas ke bawah
  const line = state.players
    .filter((player) => player.team === me.team)
    .sort(
      (a, b) => a.position.y - b.position.y || state.players.indexOf(a) - state.players.indexOf(b),
    )
  const rank = line.indexOf(me)
  const count = line.length
  const side = rank - (count - 1) / 2
  const slot = {
    x: lineX,
    y: clamp(centre + side * cfg.spacing, 1, TUNING.pitch.width - 1),
  }
  // rekan terlewati: tinggal saya, jadi tutup garis antara bola dan gawang
  if (isLastCover(state, me, ownGoal)) return lastCover(state, me, memory, ownGoal)
  // sudah terlewati bola: lari kembali ke garis
  const recover = !isGoalSide(me, ball, ownGoal)

  const mark = markOf(state, me, memory, ownGoal)
  // yang mengurus lawan tanpa bola: yang berada di sisinya
  const nearSide =
    mark &&
    state.players
      .filter((player) => player.team === me.team)
      .every(
        (other) =>
          other === me ||
          Math.abs(other.position.y - mark.position.y) >= Math.abs(me.position.y - mark.position.y),
      )
  if (!mark || !nearSide) return moveTo(me, slot, cfg.arrive, recover)

  const markDepth = Math.abs(mark.position.x - ownGoal.x)
  let ideal = slot
  // Positioning rendah kurang menggeser badan ke jalur operan (65 = rasa awal)
  const shade = cfg.laneShade * Math.min(1.4, statsOf(me.attributes).coverSkill / 0.65)
  if (markDepth < lineDepth) {
    ideal = lanePoint(ball, mark.position)
  } else if (markDepth < ballDepth) {
    // titik jalur operan pada kedalaman garis
    const along = (ballDepth - lineDepth) / Math.max(0.1, ballDepth - markDepth)
    const laneY = ball.y + (mark.position.y - ball.y) * Math.min(1, along)
    ideal = { x: lineX, y: slot.y + (laneY - slot.y) * Math.min(1, shade) }
  } else {
    const laneY = ball.y + (mark.position.y - ball.y) * 0.5
    ideal = { x: lineX, y: slot.y + (laneY - slot.y) * Math.min(1, shade) * 0.5 }
  }
  return moveTo(me, positioned(me, mark.position, ball, ownGoal, ideal), cfg.arrive, recover)
}

/**
 * Rekan yang tidak menekan.
 * - Rekan terlewati: mundur ke antara bola dan gawang.
 * - Rekan menekan: diagonal, sedikit di belakang dan merapat ke tengah atau ke lawan.
 *   Jika lawan itu sudah lebih dalam, tutup jalur operannya.
 * - Selain itu: kembali ke blok.
 * Positioning menentukan seberapa tepat posisi itu; rendah cenderung menempel lawan.
 */
const cover = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai.cover
  const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  const ball = state.ball.position
  const mark = markOf(state, me, memory, ownGoal)
  if (!mark) return block(state, me, memory)

  if (isLastCover(state, me, ownGoal)) return lastCover(state, me, memory, ownGoal)

  const pressed =
    state.possession !== null &&
    state.possession !== me.team &&
    state.players.some(
      (mate) =>
        mate !== me &&
        mate.team === me.team &&
        (mate.state === 'press' ||
          mate.state === 'tackle' ||
          length(sub(ball, mate.position)) < TUNING.ai.press.mateNear),
    )
  if (!pressed) return block(state, me, memory)

  const behind = dropPoint(ball, ownGoal, cfg.depth)
  const toward = Math.sign(mark.position.y - ball.y) || Math.sign(ownGoal.y - ball.y) || 1
  const diagonal = {
    x: behind.x,
    y: clamp(behind.y + toward * cfg.spread, 1, TUNING.pitch.width - 1),
  }
  const deeper = length(sub(mark.position, ownGoal)) < length(sub(diagonal, ownGoal))
  const ideal = deeper ? lanePoint(ball, mark.position) : diagonal
  const spot = positioned(me, mark.position, ball, ownGoal, ideal)
  return moveTo(me, spot, cfg.arrive, length(sub(spot, me.position)) > 1.5)
}

/** Pemain berada di antara bola dan gawang sendiri. */
const isGoalSide = (player: Player, ball: Vec, ownGoal: Vec) => {
  const offset = sub(player.position, ball)
  const toGoal = sub(ownGoal, ball)
  return offset.x * toGoal.x + offset.y * toGoal.y > 0
}

/** Pemicu press. Di luar itu pemain tetap di blok. */
const shouldEngage = (state: MatchState, me: Player, carrier: Player) => {
  const cfg = TUNING.ai.press
  const ball = state.ball.position
  const gap = length(sub(ball, me.position))
  const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
  if (length(sub(ownGoal, ball)) < cfg.dangerDistance) return true
  // Decision rendah menerjang dari lebih jauh tanpa menunggu pemicu
  if (gap < statsOf(me.attributes).pressReach) return true
  if (gap > cfg.range || me.energy < cfg.minEnergy) return false
  if (length(sub(ball, carrier.position)) > cfg.looseTouch) return true
  if (length(carrier.velocity) < cfg.stillSpeed) return true

  const toGoal = unit(sub(ownGoal, carrier.position))
  const aligned = Math.cos(carrier.facing) * toGoal.x + Math.sin(carrier.facing) * toGoal.y
  return aligned < Math.cos((cfg.backTurned * Math.PI) / 180)
}

const defend = (state: MatchState, me: Player, memory: AiMemory): Input => {
  const cfg = TUNING.ai
  const ball = state.ball.position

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
    if (shouldEngage(state, me, carrier)) memory.engage = cfg.press.commit
    // bola lolos dari jangkauan: berhenti memburu
    else if (gap > cfg.press.range) memory.engage = 0
    if (memory.engage === 0) return block(state, me, memory)
  }

  const blocked =
    distanceToSegment(opponent.position, me.position, ball) < TUNING.player.radius * 0.85

  const feinting = !!carrier && carrier.skillTime > 0 && stats.readsFeint
  const worthIt = (!blocked || stats.tacklesBlindly) && !feinting
  // bola yang sedang kabur cepat sulit dijangkau: tunggu terbuka daripada menerjang.
  const ballSpeed = length(state.ball.velocity)
  const towardMe =
    (me.position.x - ball.x) * state.ball.velocity.x +
      (me.position.y - ball.y) * state.ball.velocity.y >
    0
  const reachable = ballSpeed < cfg.tackleBallSpeed || towardMe
  if (
    owns &&
    gap < stats.tackleRange &&
    worthIt &&
    reachable &&
    memory.tackleCooldown === 0 &&
    me.energy >= cfg.tackleMinEnergy
  ) {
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
    engage: Math.max(0, previous.engage - dt),
    plan: previous.plan && {
      ...previous.plan,
      time: previous.plan.time - dt,
      feintWait: previous.plan.feintWait - dt,
    },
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

    const carrying = state.controller !== null && state.players[state.controller] === me
    if (state.possession !== me.team || carrying) memory.plan = null

    // baru kehilangan bola: atur napas dulu sebelum menerjang balik
    if (memory.hadBall && state.possession !== me.team)
      memory.tackleCooldown = Math.max(memory.tackleCooldown, TUNING.ai.regroup)
    memory.hadBall = state.possession === me.team
    if (state.possession === me.team) {
      memory.engage = 0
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
    const ownGoal = goalTarget(otherTeam(me.team), NO_INPUT)
    memory.urgent =
      memory.engage > 0 ||
      state.controller === null ||
      (carrying &&
        length(sub(nearestKnown(state, me, memory).position, me.position)) < TUNING.ai.paceGap) ||
      length(sub(ownGoal, state.ball.position)) < TUNING.ai.press.dangerDistance
  }
  // AI yang cermat menyimpan sebagian tenaganya
  const reserve = statsOf(me.attributes).staminaReserve
  if (me.energy < reserve) memory.winded = true
  else if (me.energy > reserve + TUNING.ai.sprintResume) memory.winded = false
  // hemat tenaga: tanpa desakan, sprint hanya saat masih segar
  const pace = !memory.urgent && me.energy < TUNING.ai.paceEnergy
  return {
    input: memory.winded || pace ? { ...memory.input, sprint: false } : memory.input,
    memory,
  }
}
