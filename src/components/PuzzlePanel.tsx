import type { useChesscomGames } from '../chesscom/useChesscomGames.ts'
import type { Puzzle } from '../puzzles/puzzles.ts'
import type { Attempt, usePuzzles } from '../puzzles/usePuzzles.ts'
import { getGradeInfo } from '../review/grades.ts'
import { GradeIcon } from './GradeIcon.tsx'
import { Icon } from './Icon.tsx'
import './PuzzlePanel.css'

type PuzzlePanelProps = {
  puzzles: ReturnType<typeof usePuzzles>
  chesscom: ReturnType<typeof useChesscomGames>
  onOpenGames: () => void
  onAnalyze: (puzzle: Puzzle) => void
}

export function PuzzlePanel({ puzzles, chesscom, onOpenGames, onAnalyze }: PuzzlePanelProps) {
  const { attempt } = puzzles
  return (
    <section className="puzzle-panel" aria-label="Puzzles">
      {attempt ? (
        <CurrentPuzzle attempt={attempt} puzzles={puzzles} onAnalyze={onAnalyze} />
      ) : (
        <PuzzleOverview puzzles={puzzles} chesscom={chesscom} onOpenGames={onOpenGames} />
      )}
      <SearchProgress puzzles={puzzles} />
    </section>
  )
}

type CurrentPuzzleProps = {
  attempt: Attempt
  puzzles: ReturnType<typeof usePuzzles>
  onAnalyze: (puzzle: Puzzle) => void
}

function CurrentPuzzle({ attempt, puzzles, onAnalyze }: CurrentPuzzleProps) {
  const { puzzle, status } = attempt
  const isSolving = status === 'solving'

  return (
    <>
      <p className="puzzle-source">
        Against {puzzle.opponent}, {formatDate(puzzle.gameTime)}
      </p>
      <h3>{getTitle(attempt)}</h3>
      <p aria-live="polite">{isSolving && getHint(attempt)}</p>

      {!isSolving && (
        <div className="played-move">
          <GradeIcon grade={puzzle.playedGrade} />
          <p>
            <strong>
              You played {puzzle.playedSan}, a {getGradeInfo(puzzle.playedGrade).label.toLowerCase()}.
            </strong>{' '}
            {puzzle.explanation}
          </p>
        </div>
      )}

      <div className="puzzle-actions">
        {isSolving ? (
          <button type="button" className="button" onClick={puzzles.showAnswer}>
            Show the answer
          </button>
        ) : (
          <button type="button" className="button primary" onClick={puzzles.startNextPuzzle}>
            {puzzles.dueCount > 0 ? 'Next puzzle' : 'Finish'}
          </button>
        )}
        {!isSolving && (
          <button type="button" className="button" onClick={() => onAnalyze(puzzle)}>
            Analyze
          </button>
        )}
      </div>

      <div className="puzzle-links">
        <button type="button" className="quiet-button" onClick={puzzles.closePuzzle}>
          All puzzles
        </button>
        <a className="quiet-button" href={puzzle.gameUrl} target="_blank" rel="noreferrer">
          Game on chess.com
        </a>
      </div>
    </>
  )
}

function getTitle({ puzzle, status }: Attempt): string {
  if (status === 'solved') return `${puzzle.solution.san} is right`
  if (status === 'answerShown') return `The answer is ${puzzle.solution.san}`
  return `Find the best move for ${puzzle.playerColor === 'w' ? 'White' : 'Black'}`
}

function getHint({ puzzle, wrongSan }: Attempt): string {
  if (!wrongSan) return 'You missed it in the game. Play your move on the board.'
  if (wrongSan === puzzle.playedSan) return `${wrongSan} is what you played in the game. Try again.`
  return `${wrongSan} isn't it. Try again.`
}

type PuzzleOverviewProps = Omit<PuzzlePanelProps, 'onAnalyze'>

function PuzzleOverview({ puzzles, chesscom, onOpenGames }: PuzzleOverviewProps) {
  const { puzzles: allPuzzles, dueCount, uncheckedGameCount, search } = puzzles
  const username = chesscom.loadedUsername ?? chesscom.savedUsername
  const isSearching = search.status === 'running'

  if (!username) {
    return (
      <div className="puzzle-overview">
        <Icon name="puzzles" size={44} />
        <p>Turns the mistakes in your chess.com games into puzzles. Look up your games first.</p>
        <button type="button" className="button primary" onClick={onOpenGames}>
          Find my games
        </button>
      </div>
    )
  }

  function renderSearchButton() {
    if (isSearching) return null
    if (chesscom.isLoading) return <p>Loading games...</p>
    if (uncheckedGameCount > 0) {
      return (
        <button
          type="button"
          className={dueCount > 0 ? 'button' : 'button primary'}
          onClick={puzzles.findPuzzles}
        >
          {allPuzzles.length > 0 ? 'Check more games' : 'Check my newest games'}
        </button>
      )
    }
    if (chesscom.hasOlderGames) {
      return (
        <button type="button" className="button" onClick={chesscom.loadOlderGames}>
          Load older games
        </button>
      )
    }
    return <p>{chesscom.errorMessage || 'Every game has been checked.'}</p>
  }

  return (
    <div className="puzzle-overview">
      <Icon name="puzzles" size={44} />
      <h3>{getOverviewTitle(allPuzzles, dueCount)}</h3>
      <p>{getOverviewText(allPuzzles, dueCount, username)}</p>
      {dueCount > 0 && (
        <button type="button" className="button primary" onClick={puzzles.startNextPuzzle}>
          Start
        </button>
      )}
      {renderSearchButton()}
    </div>
  )
}

function getOverviewTitle(allPuzzles: Puzzle[], dueCount: number): string {
  if (allPuzzles.length === 0) return 'Puzzles from your mistakes'
  if (dueCount === 0) return 'Done for now'
  return dueCount === 1 ? '1 puzzle to solve' : `${dueCount} puzzles to solve`
}

function getOverviewText(allPuzzles: Puzzle[], dueCount: number, username: string): string {
  if (allPuzzles.length === 0) {
    return `Goes through ${username}'s newest games and picks out positions where there was one clearly better move.`
  }
  if (dueCount === 0) {
    const nextDueTime = Math.min(...allPuzzles.map((puzzle) => puzzle.dueTime))
    return `The next one comes back on ${formatDate(nextDueTime)}.`
  }
  return 'The ones you miss come back the next day. The ones you solve come back later.'
}

// Stays visible during a puzzle, so you can solve while more are being found.
function SearchProgress({ puzzles }: { puzzles: ReturnType<typeof usePuzzles> }) {
  const { search, stopSearch } = puzzles
  if (search.status === 'none') return null
  if (search.status === 'failed') {
    return <p className="puzzle-search">Something went wrong while checking games. Try it again.</p>
  }

  const { gameNumber, gameCount, gameProgress } = search
  return (
    <div className="puzzle-search">
      <span>
        Checking game {gameNumber} of {gameCount}
      </span>
      <button type="button" className="quiet-button" onClick={stopSearch}>
        Stop
      </button>
      <progress value={gameNumber - 1 + gameProgress} max={gameCount} aria-label="Search progress" />
    </div>
  )
}

function formatDate(time: number): string {
  return new Date(time).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
