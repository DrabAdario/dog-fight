import { useCallback, useEffect, useState } from 'react'
import { fetchRandomDogImage, parseBreedFromUrl } from './api/dogCeo'
import {
  applyEnemyTurn,
  applyPlayerMove,
  createBattle,
  type BattleSnapshot,
} from './game/battle'
import { MAX_MOVES, pickRandomMoves } from './game/moves'
import {
  MAX_FLOORS,
  addMoveToPlayer,
  createEnemyCombatant,
  createPlayerCombatant,
  initialRun,
  levelUpPlayer,
} from './game/run'
import type { ActiveRun, DogProfile, MoveDefinition, RunSummary } from './game/types'
import './App.css'

const TREATS_KEY = 'dog-fight-treats'

type Screen =
  | { id: 'title' }
  | { id: 'hatch'; phase: 'loading' }
  | { id: 'hatch'; phase: 'error'; message: string }
  | { id: 'hatch'; phase: 'ready'; profile: DogProfile }
  | {
      id: 'run'
      run: ActiveRun
      mode:
        | { kind: 'explore' }
        | {
            kind: 'battle'
            battle: BattleSnapshot
            enemyProfile: DogProfile
          }
        | {
            kind: 'learn'
            options: MoveDefinition[]
            pending: MoveDefinition | null
          }
    }
  | { id: 'end'; summary: RunSummary }

function loadTreats(): number {
  try {
    const n = Number(localStorage.getItem(TREATS_KEY))
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
  } catch {
    return 0
  }
}

function saveTreats(n: number) {
  try {
    localStorage.setItem(TREATS_KEY, String(n))
  } catch {
    /* ignore */
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ id: 'title' })
  const [metaTreats, setMetaTreats] = useState(loadTreats)
  const [petName, setPetName] = useState('Friend')
  const [hatchSeed, setHatchSeed] = useState(0)

  useEffect(() => {
    saveTreats(metaTreats)
  }, [metaTreats])

  const startHatch = useCallback(() => {
    setScreen({ id: 'hatch', phase: 'loading' })
    const seed = Date.now() ^ (Math.random() * 0x7fffffff)
    setHatchSeed(seed)
    fetchRandomDogImage()
      .then((url) => {
        const breedLabel = parseBreedFromUrl(url)
        setPetName(breedLabel.split(' ')[0] ?? 'Friend')
        setScreen({
          id: 'hatch',
          phase: 'ready',
          profile: { imageUrl: url, breedLabel },
        })
      })
      .catch((e: Error) => {
        setScreen({
          id: 'hatch',
          phase: 'error',
          message: e.message || 'Could not reach Dog API. Try again.',
        })
      })
  }, [])

  const beginRun = useCallback(
    (profile: DogProfile) => {
      const player = createPlayerCombatant(profile, petName.trim() || 'Friend', hatchSeed)
      const run = initialRun(player)
      setScreen({ id: 'run', run, mode: { kind: 'explore' } })
    },
    [hatchSeed, petName],
  )

  const startBattle = useCallback(
    async (run: ActiveRun) => {
      const isBoss = run.floor === MAX_FLOORS
      try {
        const url = await fetchRandomDogImage()
        const breedLabel = parseBreedFromUrl(url)
        const profile: DogProfile = { imageUrl: url, breedLabel }
        const enemy = createEnemyCombatant(
          profile,
          run.floor,
          isBoss,
          hatchSeed + run.floor * 977,
        )
        const battle = createBattle(run.player, enemy)
        setScreen({
          id: 'run',
          run,
          mode: { kind: 'battle', battle, enemyProfile: profile },
        })
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Failed to load wild dog'
        alert(msg)
      }
    },
    [hatchSeed],
  )

  const finishBattleWin = useCallback((run: ActiveRun) => {
    const leveled = levelUpPlayer(run.player)
    const treats = run.treats + 1
    const nextRun: ActiveRun = {
      ...run,
      level: run.level + 1,
      player: leveled,
      treats,
    }
    const seed = hatchSeed + nextRun.floor * 131 + nextRun.level * 17
    const exclude = new Set(nextRun.player.moves.map((m) => m.id))
    const options = pickRandomMoves(3, exclude, seed)
    setMetaTreats((t) => t + 1)
    setScreen({
      id: 'run',
      run: nextRun,
      mode: { kind: 'learn', options, pending: null },
    })
  }, [hatchSeed])

  const finishRunVictory = useCallback((run: ActiveRun) => {
    const summary: RunSummary = {
      floorsCleared: MAX_FLOORS,
      treatsEarnedThisRun: run.treats,
      playerName: run.player.name,
      breedLabel: run.player.profile.breedLabel,
      won: true,
    }
    setScreen({ id: 'end', summary })
  }, [])

  const finishRunLoss = useCallback((run: ActiveRun) => {
    const summary: RunSummary = {
      floorsCleared: run.treats,
      treatsEarnedThisRun: run.treats,
      playerName: run.player.name,
      breedLabel: run.player.profile.breedLabel,
      won: false,
    }
    setScreen({ id: 'end', summary })
  }, [])

  const onPlayerMove = useCallback(
    (move: MoveDefinition) => {
      if (screen.id !== 'run' || screen.mode.kind !== 'battle') return
      let next = applyPlayerMove(screen.mode.battle, move)
      if (next.outcome === 'ongoing' && next.turn === 'enemy') {
        next = applyEnemyTurn(next, Date.now() + screen.run.floor)
      }
      if (next.outcome === 'player_won') {
        finishBattleWin({ ...screen.run, player: next.player })
        return
      }
      if (next.outcome === 'enemy_won') {
        finishRunLoss({ ...screen.run, player: next.player })
        return
      }
      setScreen({
        id: 'run',
        run: { ...screen.run, player: next.player },
        mode: {
          kind: 'battle',
          battle: next,
          enemyProfile: screen.mode.enemyProfile,
        },
      })
    },
    [screen, finishBattleWin, finishRunLoss],
  )

  const learnPick = useCallback(
    (move: MoveDefinition) => {
      if (screen.id !== 'run' || screen.mode.kind !== 'learn') return
      const { run } = screen
      if (run.player.moves.some((m) => m.id === move.id)) {
        if (run.floor >= MAX_FLOORS) {
          finishRunVictory(run)
        } else {
          setScreen({
            id: 'run',
            run: { ...run, floor: run.floor + 1 },
            mode: { kind: 'explore' },
          })
        }
        return
      }
      if (run.player.moves.length < MAX_MOVES) {
        const player = addMoveToPlayer(run.player, move)
        const afterLearn = { ...run, player }
        if (afterLearn.floor >= MAX_FLOORS) {
          finishRunVictory(afterLearn)
        } else {
          setScreen({
            id: 'run',
            run: { ...afterLearn, floor: afterLearn.floor + 1 },
            mode: { kind: 'explore' },
          })
        }
        return
      }
      setScreen({
        id: 'run',
        run,
        mode: {
          kind: 'learn',
          options: screen.mode.options,
          pending: move,
        },
      })
    },
    [screen, finishRunVictory],
  )

  const learnReplace = useCallback(
    (replaceMoveId: string) => {
      if (screen.id !== 'run' || screen.mode.kind !== 'learn') return
      const pending = screen.mode.pending
      if (!pending) return
      const player = addMoveToPlayer(screen.run.player, pending, replaceMoveId)
      const run = { ...screen.run, player }
      if (run.floor >= MAX_FLOORS) {
        finishRunVictory(run)
      } else {
        setScreen({
          id: 'run',
          run: { ...run, floor: run.floor + 1 },
          mode: { kind: 'explore' },
        })
      }
    },
    [screen, finishRunVictory],
  )

  if (screen.id === 'title') {
    return (
      <div className="screen title">
        <h1>dog-fight</h1>
        <p className="lede">Hatch an egg. Raise a dog. Survive seven floors.</p>
        <p className="meta">Treats collected (all runs): {metaTreats}</p>
        <button type="button" className="primary" onClick={startHatch}>
          New run
        </button>
      </div>
    )
  }

  if (screen.id === 'hatch') {
    if (screen.phase === 'loading') {
      return (
        <div className="screen hatch">
          <div className="egg" aria-hidden>
            ?
          </div>
          <p>Hatching… fetching a dog from Dog CEO.</p>
        </div>
      )
    }
    if (screen.phase === 'error') {
      return (
        <div className="screen hatch">
          <p className="error">{screen.message}</p>
          <button type="button" className="primary" onClick={startHatch}>
            Retry
          </button>
          <button type="button" className="ghost" onClick={() => setScreen({ id: 'title' })}>
            Back
          </button>
        </div>
      )
    }
    return (
      <div className="screen hatch">
        <p className="tag">It hatched!</p>
        <img
          className="dog-img"
          src={screen.profile.imageUrl}
          width={220}
          height={220}
          alt={screen.profile.breedLabel}
        />
        <p className="breed">{screen.profile.breedLabel}</p>
        <label className="name-field">
          Name
          <input
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            maxLength={24}
            autoComplete="off"
          />
        </label>
        <button
          type="button"
          className="primary"
          onClick={() => beginRun(screen.profile)}
        >
          Begin run
        </button>
        <button type="button" className="ghost" onClick={() => setScreen({ id: 'title' })}>
          Cancel
        </button>
      </div>
    )
  }

  if (screen.id === 'end') {
    const { summary } = screen
    return (
      <div className="screen end">
        <h2>{summary.won ? 'You cleared the run!' : 'Run over'}</h2>
        <p>
          {summary.playerName} ({summary.breedLabel})
        </p>
        <p>
          Floors cleared: {summary.floorsCleared} / {MAX_FLOORS}
        </p>
        <p>Treats this run: {summary.treatsEarnedThisRun}</p>
        {!summary.won && (
          <p className="muted">Your run lasted {summary.floorsCleared} floors.</p>
        )}
        <button
          type="button"
          className="primary"
          onClick={() => setScreen({ id: 'title' })}
        >
          Title
        </button>
      </div>
    )
  }

  const { run, mode } = screen

  if (mode.kind === 'explore') {
    const isBossNext = run.floor === MAX_FLOORS
    return (
      <div className="screen run explore">
        <header className="run-header">
          <span>Floor {run.floor} / {MAX_FLOORS}</span>
          <span>Level {run.level}</span>
          <span>Treats {run.treats}</span>
        </header>
        <div className="run-main">
          <img
            className="dog-img small"
            src={run.player.profile.imageUrl}
            width={140}
            height={140}
            alt=""
          />
          <div className="stats">
            <h2>{run.player.name}</h2>
            <p>
              HP {run.player.hp} / {run.player.maxHp} · ATK {run.player.atk} · DEF{' '}
              {run.player.def}
            </p>
            <ul className="move-list">
              {run.player.moves.map((m) => (
                <li key={m.id}>
                  {m.name} <span className="pow">{m.power}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="hint">
          {isBossNext
            ? 'Boss ahead — tough coat, harder bite.'
            : 'Wild dogs roam this floor.'}
        </p>
        <button type="button" className="primary" onClick={() => startBattle(run)}>
          {isBossNext ? 'Face the boss' : 'Enter battle'}
        </button>
      </div>
    )
  }

  if (mode.kind === 'battle') {
    const { battle, enemyProfile } = mode
    return (
      <div className="screen run battle">
        <header className="run-header">
          <span>Floor {run.floor}</span>
          <span>
            HP {battle.player.hp}/{battle.player.maxHp}
          </span>
        </header>
        <div className="arena">
          <div className="fighter">
            <img
              className="dog-img small"
              src={enemyProfile.imageUrl}
              alt={battle.enemy.name}
            />
            <div>
              <strong>{battle.enemy.name}</strong>
              <p>
                {battle.enemy.hp} / {battle.enemy.maxHp} HP
              </p>
            </div>
          </div>
          <div className="fighter player-side">
            <div>
              <strong>{battle.player.name}</strong>
              <p>
                {battle.player.hp} / {battle.player.maxHp} HP
              </p>
            </div>
            <img
              className="dog-img small"
              src={battle.player.profile.imageUrl}
              alt=""
            />
          </div>
        </div>
        <div className="log" role="log" aria-live="polite">
          {battle.log.slice(-6).map((line, i) => (
            <p key={`${i}-${line}`}>{line}</p>
          ))}
        </div>
        <div className="actions">
          <p className="turn-label">
            {battle.turn === 'player' ? 'Your turn — pick a move' : '…'}
          </p>
          <div className="move-buttons">
            {battle.player.moves.map((m) => (
              <button
                key={m.id}
                type="button"
                className="move-btn"
                disabled={battle.turn !== 'player'}
                onClick={() => onPlayerMove(m)}
              >
                <span className="mname">{m.name}</span>
                <span className="mpow">Power {m.power}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const learn = mode
  if (learn.pending) {
    return (
      <div className="screen run learn">
        <h2>Forget a move</h2>
        <p>
          Learn <strong>{learn.pending.name}</strong> — replace which move?
        </p>
        <ul className="replace-list">
          {run.player.moves.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => learnReplace(m.id)}>
                Replace {m.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="screen run learn">
      <h2>Learn a move</h2>
      <p>Pick one. (Kinds: normal, fetch, goodboy, chaos — flavor only for now.)</p>
      <div className="learn-grid">
        {learn.options.map((m) => (
          <button
            key={m.id}
            type="button"
            className="learn-card"
            onClick={() => learnPick(m)}
          >
            <span className="mname">{m.name}</span>
            <span className="mpow">Power {m.power}</span>
            <span className="mkind">{m.kind}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
