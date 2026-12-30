/** What the player holds down in a step. The rules work out what is new. */
export type Input = Readonly<{
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  jump: boolean
  shoot: boolean
  dash: boolean
  /** Stands still to aim, as in Cuphead. */
  lock: boolean
  /** Switched on in the menu, not held: whoever is hit keeps every heart. */
  isInvincible: boolean
}>

export const NO_INPUT: Input = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  shoot: false,
  dash: false,
  lock: false,
  isInvincible: false,
}
