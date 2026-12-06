/**
 * Alat ukur atribut dari catatan kejadian (`events.ts`). Bukan bagian permainan.
 * `Recorder` melengkapi hasil operan dengan memperhatikan pemain yang menguasai bola berikutnya;
 * `summarize` mengubah catatan menjadi sampel per aksi untuk pemain tertentu.
 */

import { TUNING } from './config/tuning'
import type { MatchState } from './entities/match'
import type { EventLog, GameEvent } from './events'
import type { Input } from './input'
import { distanceToSegment, type Vec } from './math'
import { defendedCentre, mouthsOf } from './systems/goals'
import { inView, isRunningForward } from './systems/pass'

const differs = (a: Input, b: Input) =>
  a.up !== b.up ||
  a.down !== b.down ||
  a.left !== b.left ||
  a.right !== b.right ||
  a.sprint !== b.sprint

export type Recorder = {
  log: EventLog
  /** Panggil setelah tiap `step` dengan state sebelum dan sesudahnya. */
  observe: (before: MatchState, after: MatchState, inputs?: Input[]) => void
}

export const createRecorder = (): Recorder => {
  const log: EventLog = []
  let open: Extract<GameEvent, { type: 'operan' }> | null = null
  let seen = 0
  let frame = 0
  let openFrame = 0
  let lastHolder: number | null = null
  let baseline: Input[] | null = null
  return {
    log,
    observe: (before, after, inputs) => {
      // akhir tiap penguasaan bola: dioper/dipertahankan atau direbut lawan
      const teamOf = (index: number) => after.players[index]?.team
      if (before.controller !== null && after.controller !== before.controller) {
        if (after.controller === null) lastHolder = before.controller
        else if (teamOf(after.controller) !== teamOf(before.controller))
          log.push({ type: 'penguasaan', by: before.controller, hilang: true })
      }
      if (lastHolder !== null && after.controller !== null) {
        log.push({
          type: 'penguasaan',
          by: lastHolder,
          hilang: teamOf(after.controller) !== teamOf(lastHolder),
        })
        lastHolder = null
      }
      if (after.pause > 0) lastHolder = null
      // tenaga dicuplik tiap setengah detik
      if (frame++ % 30 === 0)
        for (const [by, player] of after.players.entries())
          log.push({ type: 'tenaga', by, energi: player.energy })
      // pembawa bola: apakah ada rekan berlari yang terlihat untuk through ball
      if (frame % 30 === 3 && after.controller !== null) {
        const carrier = after.players[after.controller]
        const mate =
          carrier &&
          after.players.find(
            (other) =>
              other !== carrier && other.team === carrier.team && isRunningForward(other, carrier),
          )
        // hanya saat memang ada rekan yang berlari ke depan: apakah pengoper melihatnya
        if (carrier && mate) {
          const rivals = after.players.filter((rival) => rival.team !== carrier.team)
          log.push({
            type: 'pilihanOperan',
            by: after.controller,
            ada: inView(carrier, mate, rivals),
          })
        }
      }
      // penutup terakhir: seberapa dekat ia ke garis antara bola dan gawangnya
      if (frame % 30 === 2 && after.controller !== null && after.possession)
        for (const [by, player] of after.players.entries()) {
          if (player.team === after.players[after.controller]?.team) continue
          const mates = after.players.filter(
            (other) => other !== player && other.team === player.team,
          )
          const goal = defendedCentre(player.team)
          const ball = after.ball.position
          const toGoal = { x: goal.x - ball.x, y: goal.y - ball.y }
          const goalSide = (p: Vec) => (p.x - ball.x) * toGoal.x + (p.y - ball.y) * toGoal.y > 0
          if (mates.some((mate) => goalSide(mate.position))) continue
          log.push({
            type: 'penutupTerakhir',
            by,
            jarak: distanceToSegment(player.position, ball, goal),
          })
        }
      // kapan tiap pemain mulai mengubah keputusan geraknya setelah operan dilepas
      if (inputs && open && !open.result) {
        if (!baseline) baseline = inputs.map((input) => ({ ...input }))
        for (const [index, input] of inputs.entries()) {
          const was = baseline[index]
          if (!was || (open.react[index] ?? 0) < Number.POSITIVE_INFINITY) continue
          if (differs(was, input)) open.react[index] = (frame - openFrame) / 60
        }
      }
      // jarak terdekat tiap pemain ke bola selama operan meluncur
      if (
        open &&
        !open.result &&
        Math.hypot(open.aim.x - after.ball.position.x, open.aim.y - after.ball.position.y) > 1.5
      )
        for (const [index, player] of after.players.entries()) {
          const gap = Math.hypot(
            player.position.x - after.ball.position.x,
            player.position.y - after.ball.position.y,
          )
          open.closest[index] = Math.min(open.closest[index] ?? gap, gap)
        }
      // operan baru selalu menutup operan sebelumnya yang belum selesai
      for (; seen < log.length; seen++) {
        const event = log[seen]
        if (event?.type === 'operan') {
          if (open && !open.result) open.result = 'lepas'
          open = event
          openFrame = frame
          baseline = null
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

/** Jarak pemain ke garis dari bola sampai titik bidik sebuah operan. */
const distanceToLine = (point: Vec, pass: { from: Vec; aim: Vec }) => {
  const dx = pass.aim.x - pass.from.x
  const dy = pass.aim.y - pass.from.y
  const total = Math.hypot(dx, dy)
  // ujung dekat penerima tidak dihitung: menempel penerima bukan menutup jalur
  const keep = Math.max(0, total - 1.5) / (total || 1)
  return distanceToSegment(point, pass.from, {
    x: pass.from.x + dx * keep,
    y: pass.from.y + dy * keep,
  })
}

export type Samples = Record<string, number[]>

const degrees = (radians: number) => {
  const diff = Math.atan2(Math.sin(radians), Math.cos(radians))
  return Math.abs((diff * 180) / Math.PI)
}

/** Tembakan mengarah ke dalam gawang jika garis geraknya memotong garis gawang di antara tiang. */
/** Jarak dari titik tembak ke gawang sasaran yang terdekat (tengah mulutnya). */
const distanceToGoal = (shot: Extract<GameEvent, { type: 'tembak' }>) => {
  const mouths = mouthsOf(shot.velocity.x > 0 ? 'home' : 'away')
  return Math.min(
    ...mouths.map((mouth) =>
      Math.hypot(mouth.x - shot.from.x, (mouth.low + mouth.high) / 2 - shot.from.y),
    ),
  )
}

const onTarget = (shot: Extract<GameEvent, { type: 'tembak' }>) => {
  const mouths = mouthsOf(shot.velocity.x > 0 ? 'home' : 'away')
  const goalX = mouths[0]?.x ?? 0
  if (shot.velocity.x === 0) return false
  const time = (goalX - shot.from.x) / shot.velocity.x
  if (time <= 0) return false
  const y = shot.from.y + shot.velocity.y * time
  return mouths.some((mouth) => y >= mouth.low && y <= mouth.high)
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
        const weight = Math.abs(event.speed / event.idealSpeed - 1) * 100
        add('bobot operan galat (%)', weight)
        if (event.pressed) add('bobot operan galat saat ditekan (%)', weight)
        if (event.pressed) add('operan sampai saat ditekan', done)
        add('jalur operan terbuka (m)', Math.min(event.clearance, 6))
        if (event.through) add('through ball sampai', done)
        add('through ball dicoba', event.through ? 1 : 0)
      }
      if (event.to === me) add('operan ke dia sampai', done)
      // operan tim lawan: berapa yang dicegat pemain ini
      if (Math.floor(event.by / 2) !== Math.floor(me / 2)) {
        const mine = event.players[me]
        if (mine) {
          add(
            'jarak ke jalur operan lawan saat dilepas (m)',
            Math.min(distanceToLine(mine, event), 8),
          )
        }
        const reacted = event.react[me]
        if (reacted !== undefined)
          add('jeda bereaksi pada operan lawan (s)', Math.min(reacted, 1.5))
        const near = event.closest[me]
        if (near !== undefined && Number.isFinite(near))
          add('jarak terdekat ke operan lawan (m)', Math.min(near, 8))
        add(
          'operan lawan dicegat dia',
          event.receiver === me && event.result === 'dipotong' ? 1 : 0,
        )
      }
    } else if (event.type === 'tembak' && event.by === me) {
      add('tembakan on target', onTarget(event) ? 1 : 0)
      add('tembakan galat (derajat)', degrees(event.actual - event.ideal))
      add('jarak tembak (m)', distanceToGoal(event))
      // tenaga yang keluar dari muatan yang sama: kaki kuat, badan searah, tidak lelah
      const { minSpeed, maxSpeed } = TUNING.shot
      add(
        'tenaga tembakan (pengali)',
        event.speed / (minSpeed + (maxSpeed - minSpeed) * event.charge),
      )
      if (event.pressure > 0.3)
        add('tembakan galat saat ditekan (derajat)', degrees(event.actual - event.ideal))
    } else if (event.type === 'tekel' && event.by === me) {
      add('tekel menang', event.menang ? 1 : 0)
    } else if (event.type === 'tipuan' && event.by === me) {
      add('tipuan bersih', event.bersih ? 1 : 0)
    } else if (event.type === 'penguasaan' && event.by === me) {
      add('penguasaan berakhir hilang bola', event.hilang ? 1 : 0)
    } else if (event.type === 'pilihanOperan' && event.by === me) {
      add('pelari terlihat saat ada rekan berlari', event.ada ? 1 : 0)
    } else if (event.type === 'penutupTerakhir' && event.by === me) {
      add('jarak penutup terakhir ke garis bola-gawang (m)', Math.min(event.jarak, 8))
    } else if (event.type === 'tekelMulai' && event.by === me) {
      add('tekel tanpa terhalang badan', event.terhalang ? 0 : 1)
    } else if (event.type === 'tenaga' && event.by === me) {
      add('tenaga tidak habis', event.energi > 0.1 ? 1 : 0)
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
