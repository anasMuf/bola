import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['sim/**/*.sim.ts'], testTimeout: 3_600_000, disableConsoleIntercept: true },
})
