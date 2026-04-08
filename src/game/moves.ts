import type { MoveDefinition } from './types'

const POOL: MoveDefinition[] = [
  { id: 'nip', name: 'Playful Nip', power: 6, kind: 'normal' },
  { id: 'bark', name: 'Startling Bark', power: 8, kind: 'normal' },
  { id: 'zoomies', name: 'Zoomies', power: 10, kind: 'chaos' },
  { id: 'fetch', name: 'Fetch Strike', power: 9, kind: 'fetch' },
  { id: 'roll', name: 'Roll Over', power: 7, kind: 'goodboy' },
  { id: 'howl', name: 'Moon Howl', power: 11, kind: 'chaos' },
  { id: 'pounce', name: 'Sneak Pounce', power: 12, kind: 'normal' },
  { id: 'wag', name: 'Tail Whip', power: 8, kind: 'normal' },
  { id: 'treat', name: 'Treat Toss', power: 9, kind: 'fetch' },
  { id: 'belly', name: 'Belly Flop', power: 13, kind: 'goodboy' },
  { id: 'sniff', name: 'Sniff Out', power: 7, kind: 'normal' },
  { id: 'stare', name: 'Puppy Eyes', power: 10, kind: 'goodboy' },
  { id: 'dig', name: 'Dirt Spray', power: 9, kind: 'chaos' },
  { id: 'chew', name: 'Shoe Chew', power: 11, kind: 'chaos' },
  { id: 'lap', name: 'Lap Rush', power: 8, kind: 'normal' },
  { id: 'guard', name: 'Good Guard', power: 10, kind: 'goodboy' },
  { id: 'herd', name: 'Herd Nudge', power: 9, kind: 'fetch' },
  { id: 'splash', name: 'Water Bowl Splash', power: 8, kind: 'chaos' },
  { id: 'cuddle', name: 'Cuddle Crush', power: 12, kind: 'goodboy' },
  { id: 'sprint', name: 'Fence Sprint', power: 14, kind: 'normal' },
  { id: 'boop', name: 'Nose Boop', power: 7, kind: 'goodboy' },
  { id: 'yip', name: 'Annoying Yip', power: 9, kind: 'chaos' },
  { id: 'shake', name: 'Paw Shake', power: 8, kind: 'normal' },
  { id: 'chase', name: 'Squirrel Chase', power: 15, kind: 'fetch' },
  { id: 'alpha', name: 'Alpha Stare', power: 13, kind: 'normal' },
]

const byId = new Map(POOL.map((m) => [m.id, m]))

export function getMoveById(id: string): MoveDefinition | undefined {
  return byId.get(id)
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pickRandomMoves(
  count: number,
  excludeIds: Set<string>,
  seed: number,
): MoveDefinition[] {
  const rand = mulberry32(seed)
  const candidates = POOL.filter((m) => !excludeIds.has(m.id))
  const picks: MoveDefinition[] = []
  const pool = [...candidates]
  while (picks.length < count && pool.length > 0) {
    const i = Math.floor(rand() * pool.length)
    picks.push(pool[i])
    pool.splice(i, 1)
  }
  return picks
}

export function starterMoves(seed: number): MoveDefinition[] {
  return pickRandomMoves(2, new Set(), seed)
}

export const MAX_MOVES = 4
