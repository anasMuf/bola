import { createAiMemory, createMatch, type Input, step, type Team, think } from '@bola/engine'
import { useSetAtom, useStore } from 'jotai'
import { type RefObject, useEffect } from 'react'
import { lineupAtom } from '../../attributes/store/attributes'
import { bindKeyboard, emptyInput, PRIMARY_KEYS, SECONDARY_KEYS } from '../input/keyboard'
import { draw, VIEW } from '../render/draw'
import { hudAtom, type Mode, startingTeamAtom } from '../store/hud'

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

    let state = createMatch(store.get(lineupAtom), 1, store.get(startingTeamAtom))
    let paused = false
    let last = performance.now()
    let accumulator = 0
    let frame = 0
    let controlled: Team = 'home'
    let mode: Mode = 'ai'
    let showAwareness = false
    let memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
    const forget = () => {
      memories = [createAiMemory(), createAiMemory(), createAiMemory(), createAiMemory()]
    }
    const restart = () => {
      state = createMatch(
        store.get(lineupAtom),
        Math.floor(performance.now()) + 1,
        store.get(startingTeamAtom),
      )
      forget()
    }
    const primary = emptyInput()
    const secondary = emptyInput()
    const unbindPrimary = bindKeyboard(PRIMARY_KEYS, primary, () =>
      onKeys(Object.entries(primary).flatMap(([name, on]) => (on ? [name] : []))),
    )
    const unbindSecondary = bindKeyboard(SECONDARY_KEYS, secondary)
    const command = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.repeat) return
      if (event.code === 'KeyR') restart()
      if (event.code === 'KeyM') {
        mode = NEXT_MODE[mode]
        controlled = 'home'
        forget()
      }
      if (event.code === 'KeyV') showAwareness = !showAwareness
      if (event.code === 'Escape') paused = !paused
      if (event.code === 'KeyQ' && mode === 'humans') {
        controlled = controlled === 'home' ? 'away' : 'home'
      }
    }
    window.addEventListener('keydown', command)
    const unsubscribeStarting = store.sub(startingTeamAtom, () => {
      restart()
      paused = false
    })

    const loop = (now: number) => {
      if (!paused) {
        // batasi lompatan waktu saat tab tidak aktif
        accumulator += Math.min(0.1, (now - last) / 1000)
        while (accumulator >= DT) {
          // slider atribut berlaku langsung
          const lineup = store.get(lineupAtom)
          for (const player of state.players) {
            const teamIndex = player.team === 'home' ? 0 : 1
            player.attributes = lineup[teamIndex][player.slot]
          }
          const results = state.players.map((_, index) =>
            think(state, index, memories[index] ?? createAiMemory(), DT),
          )
          const [h0, h1, a0, a1] = results
          if (!h0 || !h1 || !a0 || !a1) break
          memories = [h0.memory, h1.memory, a0.memory, a1.memory]
          const inputs: [Input, Input, Input, Input] = [h0.input, h1.input, a0.input, a1.input]
          if (mode === 'ai') inputs[0] = primary
          else if (mode === 'humans') {
            const controlledIndex = controlled === 'home' ? 0 : 2
            const otherIndex = controlled === 'home' ? 2 : 0
            inputs[controlledIndex] = primary
            inputs[otherIndex] = secondary
          }
          state = step(state, inputs, DT)
          accumulator -= DT
        }
      }
      last = now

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
        awayState: state.players[2].state,
        controlled,
        mode,
        possession: state.possession,
        homeEnergy: Math.round(state.players[0].energy * 100),
        awayEnergy: Math.round(state.players[2].energy * 100),
        goal: state.pause > 0,
        paused,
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
      unsubscribeStarting()
      unbindPrimary()
      unbindSecondary()
    }
  }, [canvasRef, onKeys, setHud, store])
}
