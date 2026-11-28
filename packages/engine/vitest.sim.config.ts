import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['sim/**/*.sim.ts'], testTimeout: 900_000, disableConsoleIntercept: true },
})
