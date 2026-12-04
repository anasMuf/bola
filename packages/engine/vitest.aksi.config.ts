import { availableParallelism } from 'node:os'
import { defineConfig } from 'vitest/config'

/** Ujian aksi atribut (lihat sim/aksi.ts). Tidak ikut `sim` karena yang diukur kejadian, bukan skor. */
export default defineConfig({
  test: {
    include: ['sim/aksi-*.sim.ts'],
    testTimeout: 3_600_000,
    disableConsoleIntercept: true,
    maxWorkers: availableParallelism(),
  },
})
