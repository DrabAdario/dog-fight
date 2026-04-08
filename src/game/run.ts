import { MAX_MOVES, pickRandomMoves, starterMoves } from './moves'
import type { ActiveRun, Combatant, DogProfile, MoveDefinition } from './types'

/** ~5 min target: 7 floors, quick turn battles */
export const MAX_FLOORS = 7

export function enemyStatsForFloor(floor: number, isBoss: boolean) {
  const scale = floor + (isBoss ? 4 : 0)
  return {
    maxHp: 22 + scale * 5,
    atk: 5 + Math.floor(scale * 1.2),
    def: 3 + Math.floor(scale * 0.8),
  }
}

export function buildEnemyMoves(floor: number, seed: number): MoveDefinition[] {
  const n = 3 + (floor % 2)
  return pickRandomMoves(n, new Set(), seed + floor * 31)
}

export function createPlayerCombatant(
  profile: DogProfile,
  petName: string,
  seed: number,
): Combatant {
  const moves = starterMoves(seed)
  return {
    id: 'player',
    name: petName,
    profile,
    hp: 38,
    maxHp: 38,
    atk: 9,
    def: 5,
    moves,
  }
}

export function createEnemyCombatant(
  profile: DogProfile,
  floor: number,
  isBoss: boolean,
  seed: number,
): Combatant {
  const stats = enemyStatsForFloor(floor, isBoss)
  const label = isBoss ? `Boss ${profile.breedLabel}` : `Wild ${profile.breedLabel}`
  return {
    id: `enemy-${floor}`,
    name: label,
    profile,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    moves: buildEnemyMoves(floor, seed),
  }
}

export function levelUpPlayer(player: Combatant): Combatant {
  const maxHp = player.maxHp + 4
  const hp = Math.min(maxHp, player.hp + 10)
  return {
    ...player,
    maxHp,
    hp,
    atk: player.atk + 1,
    def: player.def + 1,
  }
}

export function initialRun(player: Combatant): ActiveRun {
  return {
    floor: 1,
    level: 1,
    player,
    treats: 0,
  }
}

export function addMoveToPlayer(
  player: Combatant,
  move: MoveDefinition,
  replaceMoveId?: string,
): Combatant {
  if (player.moves.length < MAX_MOVES) {
    if (player.moves.some((m) => m.id === move.id)) return player
    return { ...player, moves: [...player.moves, move] }
  }
  const rid = replaceMoveId ?? player.moves[0].id
  return {
    ...player,
    moves: player.moves.map((m) => (m.id === rid ? move : m)),
  }
}
