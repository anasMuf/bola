import { type Input, NO_INPUT } from '@bola/engine'

export type KeyMap = Record<string, keyof Input | readonly (keyof Input)[]>

export const PRIMARY_KEYS: KeyMap = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyE: 'sprint',
  KeyD: 'shoot',
  KeyA: 'tackle',
  Tab: 'shield',
  KeyS: ['pass', 'defend'],
  KeyW: 'through',
  KeyF: 'skill',
}

export const SECONDARY_KEYS: KeyMap = {
  KeyI: 'up',
  KeyK: 'down',
  KeyJ: 'left',
  KeyL: 'right',
  KeyU: 'sprint',
  KeyO: 'shoot',
  KeyP: 'tackle',
  BracketLeft: 'shield',
  Semicolon: ['pass', 'defend'],
  KeyY: 'through',
  KeyH: 'skill',
}

export const emptyInput = (): Input => ({ ...NO_INPUT })

export const bindKeyboard = (map: KeyMap, input: Input, onChange?: () => void) => {
  const set = (event: KeyboardEvent, pressed: boolean) => {
    const action = map[event.code]
    // biarkan shortcut sistem (Cmd+R, Cmd+Tab) bekerja
    if (!action || (pressed && (event.metaKey || event.ctrlKey))) return
    event.preventDefault()
    if (typeof action === 'string') input[action] = pressed
    else for (const key of action) input[key] = pressed
    onChange?.()
  }
  const down = (event: KeyboardEvent) => set(event, true)
  const up = (event: KeyboardEvent) => set(event, false)
  const reset = () => {
    Object.assign(input, NO_INPUT)
    onChange?.()
  }

  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', reset)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', reset)
  }
}
