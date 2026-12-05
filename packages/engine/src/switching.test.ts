import { describe, expect, it } from 'vitest'
import { createMatch, NO_INPUT, step } from './index'
import { createControl, updateControl } from './systems/switching'

const playing = (controller: number | null) => {
  const state = createMatch()
  state.controller = controller
  return state
}

describe('ganti pemain', () => {
  it('pindah otomatis ke rekan yang menerima bola', () => {
    const start = updateControl(createControl('home'), playing(0), NO_INPUT, false)
    expect(start.control.index).toBe(0)
    const next = updateControl(start.control, playing(1), NO_INPUT, false)
    expect(next.control.index).toBe(1)
  })

  it('tidak pindah saat lawan menguasai bola', () => {
    const next = updateControl(createControl('home'), playing(3), NO_INPUT, false)
    expect(next.control.index).toBe(0)
  })

  it('pilihan manual bertahan sampai pembawa bola berganti', () => {
    const start = updateControl(createControl('home'), playing(0), NO_INPUT, false)
    const manual = updateControl(start.control, playing(0), NO_INPUT, true)
    expect(manual.control.index).toBe(1)
    // bola sebentar lepas lalu kembali ke pembawa yang sama saat menggiring
    const loose = updateControl(manual.control, playing(null), NO_INPUT, false)
    const back = updateControl(loose.control, playing(0), NO_INPUT, false)
    expect(back.control.index).toBe(1)
  })

  it('pemain kedua berpindah di dalam timnya sendiri', () => {
    const next = updateControl(createControl('away'), playing(null), NO_INPUT, true)
    expect(next.control.index).toBe(3)
  })

  it('pindah manual diabaikan saat sedang mengisi tembakan', () => {
    const state = playing(0)
    state.players[0].charging = true
    const next = updateControl(createControl('home'), state, NO_INPUT, true)
    expect(next.control.index).toBe(0)
  })

  it('tombol operan yang masih ditahan tidak berlaku sampai dilepas', () => {
    const held = { ...NO_INPUT, pass: true, defend: true, right: true }
    const start = updateControl(createControl('home'), playing(0), held, false)
    const switched = updateControl(start.control, playing(1), held, false)
    expect(switched.input.pass).toBe(false)
    expect(switched.input.right).toBe(true)
    const still = updateControl(switched.control, playing(1), held, false)
    expect(still.input.pass).toBe(false)
    const released = updateControl(still.control, playing(1), NO_INPUT, false)
    const pressed = updateControl(released.control, playing(1), held, false)
    expect(pressed.input.pass).toBe(true)
  })

  it('penerima operan yang masih menahan S tidak langsung mengoper balik', () => {
    let state = createMatch()
    state.players[0].position = { x: 6, y: 6 }
    state.players[0].attributes.passing = 99
    state.players[1].position = { x: 10, y: 6 }
    state.players[2].position = { x: 18, y: 1 }
    state.players[3].position = { x: 18, y: 11 }
    state.ball.position = { x: 6.7, y: 6 }
    state.controller = 0
    state.possession = 'home'
    let control = createControl('home')
    let passes = 0
    for (let frame = 0; frame < 90; frame++) {
      const result = updateControl(control, state, { ...NO_INPUT, pass: true }, false)
      control = result.control
      const inputs = [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT] as const
      const next = step(
        state,
        inputs.map((idle, i) => (i === control.index ? result.input : idle)) as [
          typeof NO_INPUT,
          typeof NO_INPUT,
          typeof NO_INPUT,
          typeof NO_INPUT,
        ],
        1 / 60,
      )
      if (next.passTeam && !state.passTeam) passes++
      state = next
    }
    expect(control.index).toBe(1)
    expect(passes).toBe(1)
  })

  it('kendali langsung pindah ke penerima saat operan dilepas, tanpa menunggu bola sampai', () => {
    const start = updateControl(createControl('home'), playing(0), NO_INPUT, false)
    const flying = playing(null)
    flying.passTeam = 'home'
    const next = updateControl(start.control, flying, NO_INPUT, false)
    expect(next.control.index).toBe(1)
    // tidak melompat bolak-balik selama bola masih meluncur
    const again = updateControl(next.control, flying, NO_INPUT, false)
    expect(again.control.index).toBe(1)
  })

  it('penerima terkunci (digerakkan AI) sampai bola menempel, lalu bisa digerakkan', () => {
    const start = updateControl(createControl('home'), playing(0), NO_INPUT, false)
    expect(start.locked).toBe(false)
    const flying = playing(null)
    flying.passTeam = 'home'
    const next = updateControl(start.control, flying, NO_INPUT, false)
    expect(next.control.index).toBe(1)
    expect(next.locked).toBe(true)
    const stillFlying = updateControl(next.control, flying, NO_INPUT, false)
    expect(stillFlying.locked).toBe(true)
    const received = updateControl(stillFlying.control, playing(1), NO_INPUT, false)
    expect(received.locked).toBe(false)
  })

  it('Q hanya berlaku saat bertahan atau bola lepas, tidak saat menyerang', () => {
    const control = createControl('home')
    const attacking = playing(0)
    attacking.possession = 'home'
    expect(updateControl(control, attacking, NO_INPUT, true).control.index).toBe(0)

    const flying = playing(null)
    flying.passTeam = 'home'
    flying.possession = 'home'
    const switched = updateControl(
      updateControl(control, attacking, NO_INPUT, false).control,
      flying,
      NO_INPUT,
      false,
    )
    expect(updateControl(switched.control, flying, NO_INPUT, true).control.index).toBe(1)

    const defending = playing(2)
    defending.possession = 'away'
    expect(updateControl(control, defending, NO_INPUT, true).control.index).toBe(1)
    const loose = playing(null)
    expect(updateControl(control, loose, NO_INPUT, true).control.index).toBe(1)
  })
})
