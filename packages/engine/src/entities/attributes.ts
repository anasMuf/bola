export const ATTRIBUTE_GROUPS = {
  Teknik: ['dribbling', 'firstTouch', 'shooting', 'tackling'],
  Fisik: ['acceleration', 'agility', 'strength'],
  Mental: ['anticipation', 'composure', 'decision'],
} as const

export type AttributeKey = (typeof ATTRIBUTE_GROUPS)[keyof typeof ATTRIBUTE_GROUPS][number]
/** Skala 1-99. */
export type Attributes = Record<AttributeKey, number>

export const createAttributes = (value = 65): Attributes => ({
  dribbling: value,
  firstTouch: value,
  shooting: value,
  tackling: value,
  acceleration: value,
  agility: value,
  strength: value,
  anticipation: value,
  composure: value,
  decision: value,
})
