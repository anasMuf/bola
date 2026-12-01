import { defineConfig, mergeConfig } from 'vitest/config'
import full from './vitest.sim.config'

/** Simulasi cepat untuk pengembangan: 120 pertandingan per baris, hasilnya lebih kasar. */
export default mergeConfig(full, defineConfig({ test: { env: { SIM_MATCHES: '120' } } }))
