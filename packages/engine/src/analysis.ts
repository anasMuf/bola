/**
 * Alat ukur atribut dari catatan kejadian (`events.ts`). Bukan bagian permainan.
 * `Recorder` melengkapi hasil operan dengan memperhatikan pemain yang menguasai bola berikutnya;
 * `summarize` mengubah catatan menjadi sampel per aksi untuk pemain tertentu.
 */
import { TUNING } from './config/tuning'
import type { MatchState } from './entities/match'
import type { EventLog, GameEvent } from './events'

export type Recorder = {
  log: EventLog
  /** Panggil setelah tiap `step` dengan state sebelum dan sesudahnya. */
  observe: (before: MatchState, after: MatchState) => void
}

export const createRecorder = (): Recorder => {
  const log: EventLog = []
  let open: Extract<GameEvent, { type: 'operan' }> | null = null
  let seen = 0
  return {
    log,
    observe: (_before, after) => {
      // operan baru selalu menutup operan sebelumnya yang belum selesai
      for (; seen < log.length; seen++) {
        const event = log[seen]
        if (event?.type === 'operan') {
          if (open && !open.result) open.result = 'lepas'
          open = event
        }
      }
      if (!open || open.result) return
      if (after.pause > 0) {
        open.result = 'lepas'
        open = null
        return
      }
      if (after.controller === null) return
      const next = after.controller
      const owner = after.players[open.by]?.team
      open.receiver = next
      open.result =
        next === open.by ? 'kembali' : after.players[next]?.team === owner ? 'sampai' : 'dipotong'
      open = null
    },
  }
}

export type Samples = Record<string, number[]>

const degrees = (radians: number) => {
  const diff = Math.atan2(Math.sin(radians), Math.cos(radians))
  return Math.abs((diff * 180) / Math.PI)
}

/** Tembakan mengarah ke dalam gawang jika garis geraknya memotong garis gawang di antara tiang. */
const onTarget = (shot: Extract<GameEvent, { type: 'tembak' }>) => {
  const { length, width, goalWidth } = TUNING.pitch
  const goalX = shot.velocity.x > 0 ? length : 0
  if (shot.velocity.x === 0) return false
  const time = (goalX - shot.from.x) / shot.velocity.x
  if (time <= 0) return false
  const y = shot.from.y + shot.velocity.y * time
  return Math.abs(y - width / 2) <= goalWidth / 2
}

/**
 * Sampel aksi satu pemain (indeks `me`). Nilai 0/1 untuk berhasil/gagal, atau ukuran lain
 * (derajat galat, jarak). Operan hanya dihitung jika hasilnya sudah diketahui.
 */
export const summarize = (log: readonly GameEvent[], me: number): Samples => {
  const out: Samples = {}
  const add = (key: string, value: number) => {
    const list = out[key] ?? []
    list.push(value)
    out[key] = list
  }
  const press = { started: 0, won: 0 }
  const hold = { started: 0, won: 0 }
  for (const event of log) {
    if (event.type === 'operan') {
      if (!event.result) continue
      const done = event.result === 'sampai' ? 1 : 0
      if (event.by === me) {
        add('operan sampai', done)
        add('operan galat (derajat)', degrees(event.actual - event.ideal))
        if (event.pressed) add('operan sampai saat ditekan', done)
        if (event.through) add('through ball sampai', done)
        add('through ball dicoba', event.through ? 1 : 0)
      }
      if (event.to === me) add('operan ke dia sampai', done)
      // operan tim lawan: berapa yang dicegat pemain ini
      if (Math.floor(event.by / 2) !== Math.floor(me / 2))
        add(
          'operan lawan dicegat dia',
          event.receiver === me && event.result === 'dipotong' ? 1 : 0,
        )
    } else if (event.type === 'tembak' && event.by === me) {
      add('tembakan on target', onTarget(event) ? 1 : 0)
      add('tembakan galat (derajat)', degrees(event.actual - event.ideal))
      add(
        'jarak tembak (m)',
        Math.hypot(
          TUNING.pitch.length * (event.velocity.x > 0 ? 1 : 0) - event.from.x,
          TUNING.pitch.width / 2 - event.from.y,
        ),
      )
      if (event.pressure > 0.3)
        add('tembakan galat saat ditekan (derajat)', degrees(event.actual - event.ideal))
    } else if (event.type === 'tekel' && event.by === me) {
      add('tekel menang', event.menang ? 1 : 0)
    } else if (event.type === 'tekanMulai') {
      if (event.by === me) press.started++
      if (event.carrier === me) hold.started++
    } else if (event.type === 'rebut') {
      if (event.by === me) press.won++
      if (event.carrier === me) hold.won++
    } else if (event.type === 'kontrol' && event.by === me) {
      add('kontrol pertama bersih', event.bersih ? 1 : 0)
    }
  }
  // tiap tekanan adalah satu percobaan; yang berujung rebut adalah keberhasilan penekan
  for (let i = 0; i < press.started; i++) add('tekanan berujung rebut bola', i < press.won ? 1 : 0)
  for (let i = 0; i < hold.started; i++)
    add('bola dipertahankan dari tekanan', i < hold.won ? 0 : 1)
  return out
}
