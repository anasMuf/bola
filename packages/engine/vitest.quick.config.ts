import { defineConfig, mergeConfig } from 'vitest/config'
import full from './vitest.sim.config'

/** Simulasi cepat untuk pengembangan: 60 pertandingan per baris (lapangan besar membuatnya lebih lambat), hasilnya lebih kasar. */
export default mergeConfig(full, defineConfig({ test: { env: { SIM_MATCHES: '60' } } }))
