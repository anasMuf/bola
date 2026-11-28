import { createAiMemory, createMatch, type Input, step, type Team, think } from '@bola/engine'
import { useSetAtom, useStore } from 'jotai'
import { type RefObject, useEffect } from 'react'
import { lineupAtom } from '../../attributes/store/attributes'
import { bindKeyboard, emptyInput, PRIMARY_KEYS, SECONDARY_KEYS } from '../input/keyboard'
import { draw, VIEW } from '../render/draw'
import { hudAtom, type Mode } from '../store/hud'

const DT = 1 / 60
const NEXT_MODE: Record<Mode, Mode> = { ai: 'watch', watch: 'humans', humans: 'ai' }

export const useMatchLoop = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  onKeys: (active: string[]) => void,
) => {
  const setHud = useSetAtom(hudAtom)
  const store = useStore()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let state = createMatch(store.get(lineupAtom))
    let last = performance.now()
    let accumulator = 0
    let frame = 0
    let controlled: Team = 'home'
    let mode: Mode = 'ai'
    let showAwareness = false
    let memories = [createAiMemory(), createAiMemory()] as const
    const forget = () => {
      memories = [createAiMemory(), createAiMemory()]
    }
    const primary = emptyInput()
    const secondary = emptyInput()
    const unbindPrimary = bindKeyboard(PRIMARY_KEYS, primary, () =>
      onKeys(Object.entries(primary).flatMap(([name, on]) => (on ? [name] : []))),
    )
    const unbindSecondary = bindKeyboard(SECONDARY_KEYS, secondary)
    const command = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.repeat) return
      if (event.code === 'KeyR') {
        state = createMatch(store.get(lineupAtom), Math.floor(performance.now()) + 1)
        forget()
      }
      if (event.code === 'KeyM') {
        mode = NEXT_MODE[mode]
        controlled = 'home'
        forget()
      }
      if (event.code === 'KeyV') showAwareness = !showAwareness
      if (event.code === 'KeyQ' && mode === 'humans') {
        controlled = controlled === 'home' ? 'away' : 'home'
      }
    }
    window.addEventListener('keydown', command)

    const loop = (now: number) => {
      // batasi lompatan waktu saat tab tidak aktif
      accumulator += Math.min(0.1, (now - last) / 1000)
      last = now
      while (accumulator >= DT) {
        let inputs: [Input, Input] =
          controlled === 'home' ? [primary, secondary] : [secondary, primary]
        if (mode !== 'humans') {
          const home = think(state, 'home', memories[0], DT)
          const away = think(state, 'away', memories[1], DT)
          memories = [home.memory, away.memory]
          inputs = [mode === 'watch' ? home.input : primary, away.input]
        }
        // slider atribut berlaku langsung
        const lineup = store.get(lineupAtom)
        state.players[0].attributes = lineup[0]
        state.players[1].attributes = lineup[1]
        state = step(state, inputs, DT)
        accumulator -= DT
      }

      const width = Math.round(canvas.clientWidth * window.devicePixelRatio)
      const height = Math.round((width * VIEW.height) / VIEW.width)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      draw(ctx, state, width / VIEW.width, {
        controlled: mode === 'watch' ? null : controlled,
        showAwareness,
      })

      const next = {
        ...state.score,
        seconds: Math.floor(state.time),
        homeState: state.players[0].state,
        awayState: state.players[1].state,
        controlled,
        mode,
        possession: state.possession,
        homeEnergy: Math.round(state.players[0].energy * 100),
        awayEnergy: Math.round(state.players[1].energy * 100),
        goal: state.pause > 0,
      }
      // render ulang React hanya jika ada yang berubah
      setHud((hud) =>
        Object.entries(next).every(([k, v]) => hud[k as keyof typeof next] === v) ? hud : next,
      )
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', command)
      unbindPrimary()
      unbindSecondary()
    }
  }, [canvasRef, onKeys, setHud, store])
}
