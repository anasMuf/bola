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
  pass: boolean
  through: boolean // operan ke ruang di depan rekan yang berlari
  skill: boolean // tipuan: mengelak dari lawan yang menekan sambil membawa bola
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
  pass: false,
  through: false,
  skill: false,
}
