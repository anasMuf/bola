import { createAttributes, type Lineup } from '@bola/engine'
import { atom } from 'jotai'

/** Atribut [biru, merah]. Perubahan langsung berlaku di lapangan. */
export const lineupAtom = atom<Lineup>([
  [createAttributes(), createAttributes()],
  [createAttributes(), createAttributes()],
])
