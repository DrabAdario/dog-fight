import type { Combatant, MoveDefinition } from './types'

export interface BattleSnapshot {
  player: Combatant
  enemy: Combatant
  turn: 'player' | 'enemy'
  log: string[]
  outcome: 'ongoing' | 'player_won' | 'enemy_won'
}

export function createBattle(player: Combatant, enemy: Combatant): BattleSnapshot {
  return {
    player: { ...player, hp: player.hp },
    enemy: { ...enemy, hp: enemy.hp },
    turn: 'player',
    log: [`A wild ${enemy.name} appears!`],
    outcome: 'ongoing',
  }
}

export function damageForMove(
  attacker: Combatant,
  defender: Combatant,
  move: MoveDefinition,
): number {
  const raw = move.power + attacker.atk - Math.floor(defender.def * 0.5)
  return Math.max(1, raw)
}

export function applyPlayerMove(
  snap: BattleSnapshot,
  move: MoveDefinition,
): BattleSnapshot {
  if (snap.outcome !== 'ongoing' || snap.turn !== 'player') return snap
  const dmg = damageForMove(snap.player, snap.enemy, move)
  const enemyHp = Math.max(0, snap.enemy.hp - dmg)
  const enemy = { ...snap.enemy, hp: enemyHp }
  const log = [
    ...snap.log,
    `${snap.player.name} used ${move.name} for ${dmg} damage!`,
  ]
  if (enemyHp <= 0) {
    return {
      ...snap,
      enemy,
      turn: 'player',
      log: [...log, `${enemy.name} fainted!`],
      outcome: 'player_won',
    }
  }
  return { ...snap, enemy, turn: 'enemy', log }
}

function pickEnemyMove(enemy: Combatant, seed: number): MoveDefinition {
  const i = seed % enemy.moves.length
  return enemy.moves[i] ?? enemy.moves[0]
}

export function applyEnemyTurn(snap: BattleSnapshot, rngSeed: number): BattleSnapshot {
  if (snap.outcome !== 'ongoing' || snap.turn !== 'enemy') return snap
  const move = pickEnemyMove(snap.enemy, rngSeed + snap.player.hp + snap.enemy.hp)
  const dmg = damageForMove(snap.enemy, snap.player, move)
  const playerHp = Math.max(0, snap.player.hp - dmg)
  const player = { ...snap.player, hp: playerHp }
  const log = [
    ...snap.log,
    `${snap.enemy.name} used ${move.name} for ${dmg} damage!`,
  ]
  if (playerHp <= 0) {
    return {
      ...snap,
      player,
      turn: 'enemy',
      log: [...log, `${snap.player.name} fainted...`],
      outcome: 'enemy_won',
    }
  }
  return { ...snap, player, turn: 'player', log }
}
