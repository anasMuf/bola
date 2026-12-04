import { availableParallelism } from 'node:os'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['sim/balance-*.sim.ts'],
    testTimeout: 3_600_000,
    disableConsoleIntercept: true,
    // bawaan Vitest menyisakan satu core; pada mesin 2 core berkas jadi berjalan bergantian
    maxWorkers: availableParallelism(),
  },
})
