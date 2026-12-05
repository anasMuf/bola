import {
  aimPoint,
  createAiMemory,
  createControl,
  createMatch,
  type Input,
  NO_INPUT,
  passTarget,
  step,
  think,
  updateControl,
} from '@bola/engine'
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
    // satu kendali per tim; pada mode tonton hanya dipakai untuk status di layar
    let controls = [createControl('home'), createControl('away')] as const
    let requested = [false, false]
    const resetControls = () => {
      controls = [createControl('home'), createControl('away')]
      requested = [false, false]
    }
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
      resetControls()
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
        forget()
        resetControls()
      }
      if (event.code === 'KeyV') showAwareness = !showAwareness
      if (event.code === 'Escape') paused = !paused
      if (!paused && event.code === 'KeyQ' && mode !== 'watch') requested[0] = true
      if (!paused && event.code === 'KeyH' && mode === 'humans') requested[1] = true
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
          const pads = [
            mode === 'watch' ? NO_INPUT : primary,
            mode === 'humans' ? secondary : NO_INPUT,
          ] as const
          const home = updateControl(controls[0], state, pads[0], requested[0] === true)
          const away = updateControl(controls[1], state, pads[1], requested[1] === true)
          requested = [false, false]
          // pemain yang kembali ke AI memulai dengan ingatan baru, bukan keputusan basi
          for (const [i, next] of [home, away].entries()) {
            const before = controls[i]?.index
            if (before !== undefined && before !== next.control.index) {
              memories[before] = createAiMemory()
            }
          }
          controls = [home.control, away.control]
          // penerima operan digerakkan AI sampai bola menempel, supaya tidak kabur dari bola
          if (mode !== 'watch' && !home.locked) inputs[home.control.index] = home.input
          if (mode === 'humans' && !away.locked) inputs[away.control.index] = away.input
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
      const [homeControl, awayControl] = controls
      const humans =
        mode === 'watch'
          ? []
          : mode === 'ai'
            ? [{ index: homeControl.index, input: primary }]
            : [
                { index: homeControl.index, input: primary },
                { index: awayControl.index, input: secondary },
              ]
      // garis bantu ke sasaran operan; operan selalu bisa, garis merah berarti jalurnya berisiko
      const passLines = humans.flatMap(({ index, input }) => {
        const from = state.players[index]
        if (!from || state.controller !== index) return []
        const safeTarget = passTarget(state, from, input)
        const to = safeTarget ?? passTarget(state, from, input, false)
        return to
          ? [
              {
                from: from.position,
                to: input.through ? aimPoint(to, from, true) : to.position,
                safe: safeTarget !== null,
                through: input.through,
              },
            ]
          : []
      })
      draw(ctx, state, width / VIEW.width, {
        controlled: humans.map((human) => human.index),
        passLines,
        showAwareness,
      })

      const homePlayer = state.players[homeControl.index] ?? state.players[0]
      const awayPlayer = state.players[awayControl.index] ?? state.players[2]

      const next = {
        ...state.score,
        seconds: Math.floor(state.time),
        homeSlot: homePlayer.slot,
        awaySlot: awayPlayer.slot,
        homeState: homePlayer.state,
        awayState: awayPlayer.state,
        mode,
        possession: state.possession,
        homeEnergy: Math.round(homePlayer.energy * 100),
        awayEnergy: Math.round(awayPlayer.energy * 100),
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
