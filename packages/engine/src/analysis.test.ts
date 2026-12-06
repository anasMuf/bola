import { describe, expect, it } from 'vitest'
import { createRecorder, summarize } from './analysis'
import { createMatch, type EventLog, NO_INPUT, step } from './index'

/** Home 0 memegang bola, rekannya (home 1) di depan, lawan jauh. */
const setup = () => {
  const state = createMatch()
  state.players[0].position = { x: 6, y: 6 }
  state.players[0].attributes.passing = 99
  state.players[1].position = { x: 10, y: 6 }
  state.players[2].position = { x: 16, y: 2 }
  state.players[3].position = { x: 16, y: 10 }
  state.ball.position = { x: 6.7, y: 6 }
  state.possession = 'home'
  state.controller = 0
  return state
}

const play = (state: ReturnType<typeof setup>, inputs: (typeof NO_INPUT)[], frames: number) => {
  const recorder = createRecorder()
  let current = state
  for (let i = 0; i < frames; i++) {
    const before = current
    current = step(
      current,
      [inputs[0] ?? NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT],
      1 / 60,
      recorder.log,
    )
    recorder.observe(before, current)
  }
  return { recorder, current }
}

describe('pencatat kejadian', () => {
  it('tanpa log, hasil step sama dengan dengan log', () => {
    const state = setup()
    const input = { ...NO_INPUT, pass: true }
    const plain = step(state, [input, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60)
    const logged = step(state, [input, NO_INPUT, NO_INPUT, NO_INPUT], 1 / 60, [] as EventLog)
    expect(logged).toEqual(plain)
  })

  it('operan dicatat dengan hasilnya setelah diterima rekan', () => {
    const { recorder } = play(setup(), [{ ...NO_INPUT, pass: true }], 240)
    const pass = recorder.log.find((event) => event.type === 'operan')
    expect(pass).toMatchObject({ type: 'operan', by: 0, to: 1, result: 'sampai', receiver: 1 })
    expect(summarize(recorder.log, 0)['operan sampai']).toEqual([1])
    expect(summarize(recorder.log, 1)['operan ke dia sampai']).toEqual([1])
  })

  it('tembakan ke gawang tengah dihitung on target, yang melenceng tidak', () => {
    const event = (y: number) =>
      ({
        type: 'tembak',
        by: 0,
        from: { x: 40, y: 34 },
        velocity: { x: 10, y },
        ideal: 0,
        actual: 0,
        pressure: 0,
        speed: 20,
        charge: 0.5,
        stance: 0,
      }) as const
    expect(summarize([event(0)], 0)['tembakan on target']).toEqual([1])
    expect(summarize([event(8)], 0)['tembakan on target']).toEqual([0])
  })

  it('tekanan dihitung per percobaan: yang berujung rebut jadi keberhasilan penekan', () => {
    const log = [
      { type: 'tekanMulai', by: 0, carrier: 2 },
      { type: 'tekanMulai', by: 0, carrier: 2 },
      { type: 'rebut', by: 0, carrier: 2 },
    ] as const
    expect(summarize(log, 0)['tekanan berujung rebut bola']).toEqual([1, 0])
    expect(summarize(log, 2)['bola dipertahankan dari tekanan']).toEqual([0, 1])
  })

  it('cuplikan dan akhir penguasaan diringkas per pemain', () => {
    const log = [
      { type: 'penutupTerakhir', by: 0, jarak: 1.5 },
      { type: 'penutupTerakhir', by: 1, jarak: 9 },
      { type: 'pilihanOperan', by: 0, ada: true },
      { type: 'penguasaan', by: 0, hilang: true },
      { type: 'tekelMulai', by: 0, terhalang: true },
    ] as const
    const out = summarize(log, 0)
    expect(out['jarak penutup terakhir ke garis bola-gawang (m)']).toEqual([1.5])
    expect(out['pelari terlihat saat ada rekan berlari']).toEqual([1])
    expect(out['penguasaan berakhir hilang bola']).toEqual([1])
    expect(out['tekel tanpa terhalang badan']).toEqual([0])
  })

  it('Recorder mencatat kapan pemain mengubah keputusan geraknya setelah operan', () => {
    const recorder = createRecorder()
    const before = setup()
    const still = Array.from({ length: 4 }, () => ({ ...NO_INPUT }))
    const moving = still.map((input, index) => (index === 2 ? { ...input, left: true } : input))
    let current = before
    for (let frame = 0; frame < 12; frame++) {
      const prior = current
      const inputs = frame < 6 ? still : moving
      const first = frame === 0 ? [{ ...NO_INPUT, pass: true }, ...still.slice(1)] : inputs
      current = step(current, first as never, 1 / 60, recorder.log)
      recorder.observe(prior, current, inputs)
    }
    const pass = recorder.log.find((event) => event.type === 'operan')
    expect(pass?.type === 'operan' && pass.react[2]).toBeCloseTo(6 / 60, 5)
    expect(pass?.type === 'operan' && pass.react[3]).toBe(Number.POSITIVE_INFINITY)
  })
})
