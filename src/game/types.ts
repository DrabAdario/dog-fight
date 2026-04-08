export type MoveKind = 'normal' | 'fetch' | 'goodboy' | 'chaos'

export interface MoveDefinition {
  id: string
  name: string
  power: number
  kind: MoveKind
}

export interface DogProfile {
  imageUrl: string
  breedLabel: string
}

export interface Combatant {
  id: string
  name: string
  profile: DogProfile
  hp: number
  maxHp: number
  atk: number
  def: number
  moves: MoveDefinition[]
}

export interface RunSummary {
  floorsCleared: number
  treatsEarnedThisRun: number
  playerName: string
  breedLabel: string
  won: boolean
}

export interface ActiveRun {
  floor: number
  level: number
  player: Combatant
  treats: number
}
