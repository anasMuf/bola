import {
  ATTRIBUTE_GROUPS,
  type AttributeKey,
  type Attributes,
  createAttributes,
} from '@bola/engine'
import { useAtom } from 'jotai'
import { lineupAtom } from '../store/attributes'

const LABEL: Record<AttributeKey, string> = {
  dribbling: 'Dribbling',
  firstTouch: 'First touch',
  passing: 'Passing',
  shooting: 'Shooting',
  tackling: 'Tackling',
  speed: 'Speed',
  acceleration: 'Acceleration',
  agility: 'Agility',
  strength: 'Strength',
  stamina: 'Stamina',
  anticipation: 'Anticipation',
  positioning: 'Positioning (AI)',
  offTheBall: 'Off the ball (AI)',
  vision: 'Vision',
  composure: 'Composure',
  decision: 'Decision (AI)',
  flair: 'Flair',
}

const PRESETS = [
  { label: 'Seimbang 65', values: [65, 65] },
  { label: 'Biru 80, merah 50', values: [80, 50] },
  { label: 'Biru 50, merah 80', values: [50, 80] },
] as const

const SIDES = [
  { index: 0, name: 'Biru', accent: 'accent-blue-500', text: 'text-blue-400' },
  { index: 1, name: 'Merah', accent: 'accent-red-500', text: 'text-red-400' },
] as const

export function AttributePanel() {
  const [lineup, setLineup] = useAtom(lineupAtom)

  const change = (side: 0 | 1, key: AttributeKey, value: number) =>
    setLineup((previous) => {
      const playersOfSide = previous[side]
      // panel masih per tim: kedua pemain satu tim memakai nilai yang sama
      const updated: [Attributes, Attributes] = [
        { ...playersOfSide[0], [key]: value },
        { ...playersOfSide[1], [key]: value },
      ]
      return [side === 0 ? updated : previous[0], side === 1 ? updated : previous[1]]
    })

  return (
    <section className="flex flex-col gap-3" aria-label="Atribut pemain">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <h2 className="mr-2 font-semibold">Atribut</h2>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="cursor-pointer rounded border border-neutral-700 px-3 py-1 hover:border-neutral-400"
            onClick={(event) => {
              const [home, away] = preset.values
              setLineup([
                [createAttributes(home), createAttributes(home)],
                [createAttributes(away), createAttributes(away)],
              ])
              event.currentTarget.blur() // agar keyboard kembali ke permainan
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SIDES.map((side) => (
          <fieldset key={side.name} className="flex min-w-0 flex-col gap-2">
            <legend className={`mb-1 font-semibold ${side.text}`}>{side.name}</legend>
            {Object.entries(ATTRIBUTE_GROUPS).map(([group, keys]) => (
              <div key={group} className="flex flex-col gap-1">
                <p className="text-neutral-400 text-xs">{group}</p>
                {keys.map((key) => (
                  <label key={key} className="flex items-center gap-2 text-sm">
                    <span className="w-28 shrink-0">{LABEL[key]}</span>
                    <input
                      id={`${side.name}-${key}`}
                      type="range"
                      min={1}
                      max={99}
                      value={lineup[side.index][0][key]}
                      className={`min-w-0 flex-1 ${side.accent}`}
                      onChange={(e) => change(side.index, key, Number(e.target.value))}
                      onPointerUp={(e) => e.currentTarget.blur()}
                    />
                    <span className="w-6 text-right font-mono tabular-nums">
                      {lineup[side.index][0][key]}
                    </span>
                  </label>
                ))}
              </div>
            ))}
          </fieldset>
        ))}
      </div>
    </section>
  )
}
