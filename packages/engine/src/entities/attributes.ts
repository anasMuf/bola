export const ATTRIBUTE_GROUPS = {
  Teknik: ['dribbling', 'firstTouch', 'passing', 'shooting', 'tackling'],
  Fisik: ['speed', 'acceleration', 'agility', 'strength', 'stamina'],
  Mental: ['anticipation', 'positioning', 'offTheBall', 'vision', 'composure', 'decision', 'flair'],
} as const

export type AttributeKey = (typeof ATTRIBUTE_GROUPS)[keyof typeof ATTRIBUTE_GROUPS][number]
/** Skala 1-99. */
export type Attributes = Record<AttributeKey, number>

export const createAttributes = (value = 65): Attributes => ({
  dribbling: value,
  firstTouch: value,
  passing: value,
  shooting: value,
  tackling: value,
  speed: value,
  acceleration: value,
  agility: value,
  strength: value,
  stamina: value,
  anticipation: value,
  positioning: value,
  offTheBall: value,
  vision: value,
  composure: value,
  decision: value,
  flair: value,
})
