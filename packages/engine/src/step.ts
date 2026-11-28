import { TUNING } from './config/tuning'
import { cloneMatch, kickoff, type MatchState } from './entities/match'
import { isBusy } from './entities/player'
import { type Input, NO_INPUT } from './input'
import { chooseController, dribble, shoot } from './systems/action'
import { collide, moveBall, popLoose } from './systems/ball'
import { separate } from './systems/contact'
import { readBall, resolvePress } from './systems/defend'
import { movePlayer } from './systems/movement'
import { phaseOf, releaseBall, updatePossession } from './systems/possession'
import { updateStamina } from './systems/stamina'
import { moveBusy, resolveTackles, startTackle } from './systems/tackle'
import { heavyTouch } from './systems/touch'

/** Murni: state lama tidak diubah. Urutan input: [home, away]. */
export const step = (
  previous: MatchState,
  inputs: readonly [Input, Input],
  dt: number,
): MatchState => {
  const state = cloneMatch(previous)
  state.time += dt

  if (state.pause > 0) {
    state.pause -= dt
    if (state.pause <= 0) {
      const [a, b] = state.players
      Object.assign(state, kickoff([a.attributes, b.attributes]), { pause: 0 })
      // tenaga terbawa ke kickoff berikutnya, ditambah pemulihan selama jeda
      for (const [i, before] of [a, b].entries()) {
        const player = state.players[i]
        if (!player) continue
        player.energy = Math.min(1, before.energy + TUNING.stamina.goalRecovery)
        player.exhausted = before.exhausted && player.energy < TUNING.stamina.recoverThreshold
      }
    } else moveBall(state.ball, dt)
    return state
  }

  const [home, away] = state.players
  const turns = [
    { player: home, opponent: away, input: inputs[0] },
    { player: away, opponent: home, input: inputs[1] },
  ]

  for (const { player, opponent, input } of turns) {
    player.touchCooldown = Math.max(0, player.touchCooldown - dt)
    player.lock = Math.max(0, player.lock - dt)
    const phase = phaseOf(state, player.team)
    readBall(player, state.ball, dt)
    // tekel hanya saat bertahan atau bola lepas
    if (phase === 'attack') player.tackleHeld = input.tackle
    else startTackle(player, input, state.ball)
    if (isBusy(player)) moveBusy(player, state.ball, dt)
    // saat berbalik untuk menembak, tombol gerak diabaikan
    else {
      const carrying = state.controller === player.team
      const keys = player.pending ? NO_INPUT : input
      movePlayer(player, keys, opponent, phase, carrying, dt)
    }
  }
  for (const player of state.players) updateStamina(player, dt)
  separate(home, away)

  for (const { player, opponent, input } of turns) {
    if (isBusy(player)) continue
    if (phaseOf(state, player.team) === 'attack') shoot(state, player, opponent, input, dt)
    else {
      player.charging = false
      player.charge = 0
      player.pending = null
    }
  }
  if (resolveTackles(home, away, state.ball)) releaseBall(state)
  for (const { player, opponent } of turns) {
    if (state.possession !== opponent.team) player.pressTime = 0
    else if (resolvePress(player, opponent, state.ball, dt)) releaseBall(state)
  }

  const controller = chooseController(state.players, state.ball, state.controller, state.possession)
  const received = controller && controller.team !== state.possession
  state.controller = controller?.team ?? null
  if (controller) {
    if (received && heavyTouch(controller, state.ball)) state.controller = null
    else dribble(controller, state.ball, dt)
  }

  updatePossession(state, dt)

  const goal = moveBall(state.ball, dt)
  // sesaat setelah menembak, bola tidak boleh terpantul badan penembaknya
  // urutan digilir agar saat bola terjepit tidak ada tim yang selalu diuntungkan
  const order = Math.floor(state.time * 60) % 2 === 0 ? [home, away] : [away, home]
  for (const player of order) {
    if (player.touchCooldown === 0) collide(player, state.ball)
  }
  if (!state.controller) popLoose(state)

  if (goal) {
    state.score[goal] += 1
    state.pause = TUNING.goalPause
    state.ball.velocity = { x: 0, y: 0 }
  }
  return state
}
