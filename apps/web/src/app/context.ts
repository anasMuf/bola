import type { createStore } from 'jotai'

export type RouterContext = { store: ReturnType<typeof createStore> }
