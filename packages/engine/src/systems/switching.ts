/**
 * Kendali manusia: pemain mana dalam satu tim yang digerakkan keyboard.
 * Bukan bagian `step`; dipakai UI untuk mengisi `Input` pemain yang benar.
 */
import type { MatchState } from '../entities/match'
import type { Team } from '../entities/player'
import type { Input } from '../input'

/** Tombol aksi yang, jika masih ditahan saat pindah pemain, harus ditekan ulang. */
const LATCHABLE = ['pass', 'through', 'shoot', 'tackle', 'skill'] as const

export type Control = {
  index: number // indeks pemain yang dikendalikan dalam `players`
  lastCarrier: number | null // pembawa bola terakhir, agar pindah otomatis hanya saat berganti
  latched: readonly (typeof LATCHABLE)[number][]
}

export const createControl = (team: Team): Control => ({
  index: team === 'home' ? 0 : 2,
  lastCarrier: null,
  latched: [],
})

const teammateOf = (state: MatchState, index: number) => {
  const team = state.players[index]?.team
  const mate = state.players.findIndex((player, i) => i !== index && player.team === team)
  return mate === -1 ? index : mate
}

/**
 * Pindah otomatis saat rekan setim baru menguasai bola, atau manual lewat `requested`.
 * Pilihan manual bertahan sampai pembawa bola berganti. `input` yang dikembalikan sudah
 * menahan tombol aksi yang belum dilepas sejak perpindahan. `locked` benar selama operan
 * timnya meluncur dan pemain terpilih adalah penerima: penerima digerakkan AI sampai bola
 * menempel padanya, supaya tidak bisa kabur dari bola.
 */
export const updateControl = (
  previous: Control,
  state: MatchState,
  input: Input,
  requested: boolean,
): { control: Control; input: Input; locked: boolean } => {
  const team = state.players[previous.index]?.team
  let { index, lastCarrier } = previous

  const current = state.players[index]
  // saat sedang mengisi tembakan, pindah manual diabaikan agar tembakan tidak lepas sendiri
  // pindah manual hanya saat bertahan atau bola lepas; saat tim menyerang (menguasai bola atau
  // operannya meluncur) kendali diatur otomatis
  const attacking = state.possession === team || state.passTeam === team
  if (requested && !attacking && current && !current.charging && !current.pending) {
    index = teammateOf(state, index)
  }

  // operan dilepas: kendali langsung pindah ke penerima, tidak menunggu bola sampai
  const passer = state.players[index]
  if (
    state.pause === 0 &&
    state.controller === null &&
    state.passTeam === team &&
    lastCarrier === index &&
    passer?.team === team
  )
    index = teammateOf(state, index)

  if (state.pause > 0) lastCarrier = null
  else if (state.controller !== null && state.controller !== lastCarrier) {
    lastCarrier = state.controller
    if (state.players[state.controller]?.team === team) index = state.controller
  }

  const latched =
    index === previous.index
      ? previous.latched.filter((key) => input[key])
      : LATCHABLE.filter((key) => input[key])
  const filtered = { ...input }
  for (const key of latched) filtered[key] = false

  const locked =
    state.pause === 0 &&
    state.controller === null &&
    state.passTeam === team &&
    lastCarrier !== null &&
    index !== lastCarrier
  return { control: { index, lastCarrier, latched }, input: filtered, locked }
}
