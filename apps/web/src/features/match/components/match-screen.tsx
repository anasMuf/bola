import type { PlayerState } from '@bola/engine'
import { useAtom, useAtomValue } from 'jotai'
import { useRef, useState } from 'react'
import { AttributePanel } from '../../attributes/components/attribute-panel'
import { VIEW } from '../render/draw'
import { hudAtom, type Mode, startingTeamAtom } from '../store/hud'
import { useMatchLoop } from './use-match-loop'

const CONTROLS = [
  { action: 'up down left right', key: '← ↑ ↓ →', label: 'Gerak' },
  { action: 'sprint', key: 'E', label: 'Sprint' },
  { action: 'shoot', key: 'D', label: 'Tembak (tahan, lepas)', when: 'attack' },
  { action: '', key: 'D + ↑/↓', label: 'Bidik tiang atas/bawah', when: 'attack' },
  { action: 'shield', key: 'Tab', label: 'Lindungi bola', when: 'attack' },
  { action: 'pass', key: 'S', label: 'Operan ke kaki', when: 'attack' },
  { action: 'through', key: 'W', label: 'Operan ke ruang (through ball)', when: 'attack' },
  { action: 'skill', key: 'F', label: 'Tipuan (mengelak lawan yang menekan)', when: 'attack' },
  { action: 'tackle', key: 'A', label: 'Tekel', when: 'defend' },
  { action: 'defend', key: 'S', label: 'Bayangi (+E: press)', when: 'defend' },
  { action: '', key: 'Q', label: 'Ganti pemain' },
  { action: '', key: 'M', label: 'Ganti mode' },
  { action: '', key: 'V', label: 'Lihat awareness' },
  { action: '', key: 'Esc', label: 'Pause' },
]

const STATE_LABEL: Record<PlayerState, string> = {
  idle: 'Diam',
  run: 'Lari',
  sprint: 'Sprint',
  shield: 'Lindungi bola',
  turn: 'Berbalik',
  aim: 'Memutar badan',
  shadow: 'Membayangi',
  press: 'Press',
  tackle: 'Tekel',
  stunned: 'Jeda',
}

const MODE_LABEL: Record<Mode, string> = {
  ai: 'Mode lawan AI: kamu biru.',
  watch: 'Mode tonton: AI lawan AI.',
  humans: 'Mode dua manusia: cincin putih tombol utama (biru), cincin kuning orang kedua (merah).',
}

export function MatchScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState<string[]>([])
  const hud = useAtomValue(hudAtom)
  const [startingTeam, setStartingTeam] = useAtom(startingTeamAtom)
  useMatchLoop(canvasRef, setActive)
  const clock = `${Math.floor(hud.seconds / 60)}:${String(hud.seconds % 60).padStart(2, '0')}`

  return (
    <section className="mx-auto flex max-w-4xl flex-col gap-3">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-semibold text-lg">Arena latihan</h1>
        <p className="font-mono text-neutral-400 tabular-nums">{clock}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-neutral-400">Memulai dengan bola:</span>
        {(['home', 'away'] as const).map((team) => (
          <button
            key={team}
            type="button"
            className={`cursor-pointer rounded border px-3 py-1 ${
              startingTeam === team
                ? 'border-amber-400 text-amber-300'
                : 'border-neutral-700 hover:border-neutral-400'
            }`}
            onClick={(event) => {
              setStartingTeam(team)
              event.currentTarget.blur()
            }}
          >
            {team === 'home' ? 'Biru' : 'Merah'}
          </button>
        ))}
        <span className="text-neutral-500">(R untuk mengulang)</span>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          className="mx-auto block rounded-lg bg-neutral-900"
          style={{
            aspectRatio: `${VIEW.width} / ${VIEW.height}`,
            width: `min(100%, calc(80vh * ${VIEW.width / VIEW.height}))`,
          }}
          aria-label="Lapangan latihan"
        />
        {hud.goal && (
          <p className="absolute inset-x-0 top-6 text-center font-bold text-4xl">Gol!</p>
        )}
        {hud.paused && (
          <p className="absolute inset-0 flex items-center justify-center rounded-lg bg-neutral-950/70 font-bold text-2xl">
            Paused — Esc untuk lanjut
          </p>
        )}
      </div>

      <p className="text-neutral-400 text-sm">
        Klik lapangan dulu agar keyboard aktif. Setengah lapangan: biru (3) menyerang gawang besar
        di kanan; merah (2) bertahan, dan jika merebut bola menyerang salah satu dari dua gawang
        kecil di garis tengah (kiri). {MODE_LABEL[hud.mode]}{' '}
        {hud.mode !== 'watch' &&
          'Kendali pindah otomatis ke pemain tim yang menguasai bola. Garis putus-putus menunjukkan sasaran operan.'}{' '}
        R untuk mengulang, Esc untuk pause.
      </p>
      <p className="text-sm">
        <span className="text-blue-400">Biru {hud.homeSlot + 1}</span>: {STATE_LABEL[hud.homeState]}{' '}
        ({hud.homeEnergy}%) · <span className="text-red-400">Merah {hud.awaySlot + 1}</span>:{' '}
        {STATE_LABEL[hud.awayState]} ({hud.awayEnergy}%) ·{' '}
        {hud.possession
          ? `${hud.possession === 'home' ? 'Biru' : 'Merah'} menyerang`
          : 'Bola lepas'}
      </p>
      {hud.mode === 'humans' && (
        <p className="text-neutral-400 text-sm">
          Orang kedua: I J K L gerak, U sprint, O tembak, P tekel, [ lindungi bola, ; operan atau
          bayangi, H ganti pemain.
        </p>
      )}

      <ul className="flex flex-wrap gap-2 text-sm">
        {CONTROLS.map((c) => {
          // redupkan tombol yang tidak berlaku pada kondisi pemain saat ini
          const attacking = hud.possession === 'home'
          const disabled = c.when !== undefined && (c.when === 'attack') !== attacking
          const on = c.action.split(' ').some((a) => active.includes(a))
          return (
            <li
              key={c.label}
              className={`rounded border px-3 py-1 ${on ? 'border-amber-400 bg-amber-400 text-neutral-950' : 'border-neutral-700'} ${disabled ? 'opacity-35' : ''}`}
            >
              <kbd className="font-mono">{c.key}</kbd> {c.label}
            </li>
          )
        })}
      </ul>

      <AttributePanel />
    </section>
  )
}
