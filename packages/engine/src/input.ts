export type Input = {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
  sprint: boolean
  shoot: boolean
  tackle: boolean
  shield: boolean
  defend: boolean
}

export const NO_INPUT: Readonly<Input> = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  shoot: false,
  tackle: false,
  shield: false,
  defend: false,
}
