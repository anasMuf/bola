import { TUNING } from './config/tuning'
import { cloneMatch, kickoff, type Lineup, type MatchState } from './entities/match'
import { isBusy, otherTeam, type Player } from './entities/player'
import type { EventLog } from './events'
import { type Input, NO_INPUT } from './input'
import { distanceToSegment, length } from './math'
import { chooseController, dribble, shoot } from './systems/action'
import { collide, moveBall, popLoose } from './systems/ball'
import { separate } from './systems/contact'
import { readBall, resolvePress } from './systems/defend'
import { movePlayer } from './systems/movement'
import { tryPass } from './systems/pass'
import { phaseOf, releaseBall, updatePossession } from './systems/possession'
import { keepDistance } from './systems/restart'
import { trySkill } from './systems/skill'
import { updateStamina } from './systems/stamina'
import { moveBusy, resolveTackles, startTackle } from './systems/tackle'
import { heavyTouch } from './systems/touch'

/** Lawan terdekat, dipakai untuk adu badan, tembakan, dan tekel. */
const nearestOpponent = (state: MatchState, player: Player): Player => {
  let best = player
  let bestGap = Number.POSITIVE_INFINITY
  for (const rival of state.players) {
    if (rival.team === player.team) continue
    const gap = length({
      x: rival.position.x - player.position.x,
      y: rival.position.y - player.position.y,
    })
    if (gap < bestGap) {
      best = rival
      bestGap = gap
    }
  }
  return best
}

const lineupOf = (state: MatchState): Lineup => [
  state.players.filter((player) => player.team === 'home').map((player) => player.attributes),
  state.players.filter((player) => player.team === 'away').map((player) => player.attributes),
]

/** Murni: state lama tidak diubah. Urutan input sama dengan `state.players`: pemain home dulu, lalu away. */
export const step = (
  previous: MatchState,
  inputs: readonly Input[],
  dt: number,
  log?: EventLog,
): MatchState => {
  const state = cloneMatch(previous)
  state.time += dt

  if (state.pause > 0) {
    state.pause -= dt
    if (state.pause <= 0) {
      const before = state.players.map((player) => ({
        energy: player.energy,
        exhausted: player.exhausted,
      }))
      Object.assign(state, kickoff(lineupOf(state), state.restartTeam), { pause: 0 })
      // tenaga terbawa ke kickoff berikutnya, ditambah pemulihan selama jeda
      for (const [i, old] of before.entries()) {
        const player = state.players[i]
        if (!player || !old) continue
        player.energy = Math.min(1, old.energy + TUNING.stamina.goalRecovery)
        player.exhausted = old.exhausted && player.energy < TUNING.stamina.recoverThreshold
      }
    } else moveBall(state.ball, dt)
    return state
  }

  const turns = state.players.map((player, index) => ({
    player,
    index,
    opponent: nearestOpponent(state, player),
    input: inputs[index] ?? NO_INPUT,
  }))

  for (const { player, index, opponent, input } of turns) {
    player.touchCooldown = Math.max(0, player.touchCooldown - dt)
    player.lock = Math.max(0, player.lock - dt)
    player.skillTime = Math.max(0, player.skillTime - dt)
    player.skillCooldown = Math.max(0, player.skillCooldown - dt)
    const phase = phaseOf(state, player.team)
    readBall(player, state.ball, dt)
    // tekel hanya saat bertahan atau bola lepas
    if (phase === 'attack') player.tackleHeld = input.tackle
    else {
      const before = player.state
      startTackle(player, input, state.ball)
      if (log && before !== 'tackle' && player.state === 'tackle') {
        const carrier = state.controller !== null ? state.players[state.controller] : undefined
        log.push({
          type: 'tekelMulai',
          by: index,
          terhalang:
            !!carrier &&
            carrier.team !== player.team &&
            distanceToSegment(carrier.position, player.position, state.ball.position) <
              TUNING.player.radius * 0.85,
        })
      }
    }
    if (isBusy(player)) {
      const lunging = player.state === 'tackle'
      moveBusy(player, state.ball, dt)
      // terjangan habis tanpa menyentuh bola
      if (lunging && player.state === 'stunned')
        log?.push({ type: 'tekel', by: index, menang: false })
    }
    // saat berbalik untuk menembak, tombol gerak diabaikan
    else {
      const carrying = state.controller === index
      const keys = player.pending ? NO_INPUT : input
      movePlayer(player, keys, opponent, phase, carrying, dt)
    }
  }
  for (const player of state.players) updateStamina(player, dt)
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i]
      const b = state.players[j]
      if (a && b) separate(a, b)
    }
  }
  keepDistance(state)

  for (const { player, opponent, input } of turns) {
    if (isBusy(player)) continue
    if (phaseOf(state, player.team) === 'attack') {
      // operan hanya sekali per tekan; bola yang dilepas tidak ikut ditembak
      const wants = input.pass || input.through
      const passed = wants && !player.passHeld && tryPass(state, player, input, log)
      player.passHeld = wants
      const skilled =
        input.skill && !player.skillHeld && trySkill(state, player, opponent, input, log)
      player.skillHeld = input.skill
      if (!passed && !skilled) shoot(state, player, opponent, input, dt, log)
    } else {
      // tombol yang sudah ditahan sebelum menguasai bola tidak dihitung sebagai operan baru
      player.passHeld = input.pass || input.through
      player.skillHeld = input.skill
      player.charging = false
      player.charge = 0
      player.pending = null
    }
  }

  const holder = state.controller !== null ? state.players[state.controller] : undefined
  // selama tipuan, bola tak bisa direbut: terjangan lawan lewat begitu saja
  const evading = !!holder && holder.skillTime > 0
  const tackled = evading
    ? null
    : resolveTackles(state.players, state.ball, holder ?? null, state.restartTeam)
  if (tackled) {
    if (tackled.winner)
      log?.push({ type: 'tekel', by: state.players.indexOf(tackled.winner), menang: true })
    if (tackled.team) state.lastTouch = tackled.team
    releaseBall(state)
  }

  // press: pemain bertahan menempel pembawa bola
  const carrier = state.controller !== null ? state.players[state.controller] : undefined
  if (carrier) {
    for (const { player } of turns) {
      if (player === carrier) continue
      if (player.team === carrier.team) {
        player.pressTime = 0
        continue
      }
      const began = player.pressTime === 0
      const won = carrier.skillTime > 0 ? false : resolvePress(player, carrier, state.ball, dt)
      const by = state.players.indexOf(player)
      const holder = state.players.indexOf(carrier)
      if (began && (player.pressTime > 0 || won))
        log?.push({ type: 'tekanMulai', by, carrier: holder })
      if (won) {
        log?.push({ type: 'rebut', by, carrier: holder })
        state.lastTouch = player.team
        releaseBall(state)
        break
      }
    }
  } else {
    for (const player of state.players) player.pressTime = 0
  }

  const controller = chooseController(state)
  const received = controller !== null && controller.team !== state.possession
  state.controller = controller ? state.players.indexOf(controller) : null
  if (controller) {
    // tim yang memegang bola mencatat sentuhan terakhir dan memakai hak restart
    state.lastTouch = controller.team
    state.restartTeam = null
    state.passTeam = null
    const heavy = received && heavyTouch(controller, state.ball)
    if (received) log?.push({ type: 'kontrol', by: state.controller ?? -1, bersih: !heavy })
    if (heavy) state.controller = null
    else dribble(controller, state.ball, dt)
  }

  updatePossession(state, dt)

  const ballEvent = moveBall(state.ball, dt)
  // sesaat setelah menembak, bola tidak boleh terpantul badan penembaknya
  // urutan digilir agar saat bola terjepit tidak ada tim yang selalu diuntungkan
  if (!ballEvent.out) {
    const offset = Math.floor(state.time * 60) % state.players.length
    const order = [...state.players.slice(offset), ...state.players.slice(0, offset)]
    for (const player of order) {
      if (player.touchCooldown > 0 || !collide(player, state.ball)) continue
      // pantulan badan juga sentuhan: menentukan hak restart dan mengakhiri operan
      state.lastTouch = player.team
      state.passTeam = null
    }
    if (state.controller === null && !state.restartTeam) popLoose(state)
    if (length(state.ball.velocity) < TUNING.pass.flightEndSpeed) state.passTeam = null
  }

  if (ballEvent.goal) {
    state.score[ballEvent.goal] += 1
    state.pause = TUNING.goalPause
    // tim yang kebobolan memulai lagi dengan bola
    state.restartTeam = otherTeam(ballEvent.goal)
    state.ball.velocity = { x: 0, y: 0 }
  } else if (ballEvent.out) {
    // bola keluar: bola dan semua pemain kembali ke posisi awal; tim yang tidak terakhir
    // menyentuh bola memegangnya. Tenaga tetap terbawa, tanpa pemulihan tambahan.
    const restartTeam = state.lastTouch ? otherTeam(state.lastTouch) : null
    const energy = state.players.map((player) => ({
      energy: player.energy,
      exhausted: player.exhausted,
    }))
    Object.assign(state, kickoff(lineupOf(state), restartTeam))
    for (const [i, old] of energy.entries()) {
      const player = state.players[i]
      if (!player || !old) continue
      player.energy = old.energy
      player.exhausted = old.exhausted
    }
  }
  return state
}
