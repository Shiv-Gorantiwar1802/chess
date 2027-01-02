import { useEffect, useRef, useState } from 'react'
import { parseGameText } from '../chess/gameText.ts'
import { getEndOfLine, getPath, START_ID, type PlayedMove } from '../chess/moveTree.ts'
import type { ChesscomGame } from '../chesscom/chesscomGames.ts'
import { StockfishEngine } from '../engine/StockfishEngine.ts'
import { reviewGame } from '../review/reviewGame.ts'
import { createPuzzles, isCorrectMove, type Puzzle } from './puzzles.ts'
import {
  readCollections,
  saveCollections,
  type PuzzleCollection,
  type PuzzleCollections,
} from './puzzleStorage.ts'
import { getDuePuzzles, getNextPuzzle, scheduleAgain } from './schedule.ts'

const GAMES_PER_SEARCH = 10
const EMPTY_COLLECTION: PuzzleCollection = { puzzles: [], checkedGameUrls: [] }

// What happened so far on the puzzle that's on the board.
export type Attempt = {
  puzzle: Puzzle
  status: 'solving' | 'solved' | 'answerShown'
  // The last wrong move, like "Nf3".
  wrongSan?: string
}

export type PuzzleSearch =
  | { status: 'none' }
  | { status: 'running'; gameNumber: number; gameCount: number; gameProgress: number }
  | { status: 'failed' }

// Finds puzzles in a player's games, and keeps track of the one being solved.
export function usePuzzles(username: string, games: ChesscomGame[]) {
  const [collections, setCollections] = useState<PuzzleCollections>(readCollections)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [search, setSearch] = useState<PuzzleSearch>({ status: 'none' })
  // When the list of due puzzles was last worked out.
  const [checkTime, setCheckTime] = useState(() => Date.now())
  const engineRef = useRef<StockfishEngine | null>(null)

  const collectionKey = username.toLowerCase()
  const collection = collections[collectionKey] ?? EMPTY_COLLECTION
  const uncheckedGames = games.filter((game) => !collection.checkedGameUrls.includes(game.url))

  useEffect(() => saveCollections(collections), [collections])
  useEffect(() => closeEngine, [])

  function updateCollection(update: (collection: PuzzleCollection) => PuzzleCollection) {
    setCollections((previous) => ({
      ...previous,
      [collectionKey]: update(previous[collectionKey] ?? EMPTY_COLLECTION),
    }))
  }

  // Reviews the newest games that haven't been checked yet, one at a time.
  async function findPuzzles() {
    const gamesToCheck = uncheckedGames.slice(0, GAMES_PER_SEARCH)
    const showProgress = (gameIndex: number, gameProgress: number) =>
      setSearch({
        status: 'running',
        gameNumber: gameIndex + 1,
        gameCount: gamesToCheck.length,
        gameProgress,
      })

    closeEngine()
    showProgress(0, 0)
    const engine = new StockfishEngine(
      () => {},
      () => fail(engine),
    )
    engineRef.current = engine
    const isCanceled = () => engineRef.current !== engine

    try {
      for (const [gameIndex, game] of gamesToCheck.entries()) {
        const tree = parseGameText(game.pgn)
        const path = getPath(tree, getEndOfLine(tree, START_ID))
        const review = await reviewGame(path, tree.headers, engine, (checkedCount) => {
          if (!isCanceled()) showProgress(gameIndex, checkedCount / path.length)
        })
        if (isCanceled()) return

        const newPuzzles = createPuzzles(game, review.moves)
        updateCollection(({ puzzles, checkedGameUrls }) => ({
          puzzles: [...puzzles, ...newPuzzles],
          checkedGameUrls: [...checkedGameUrls, game.url],
        }))
      }
      stopSearch()
    } catch {
      fail(engine)
    }
  }

  function fail(engine: StockfishEngine) {
    if (engineRef.current !== engine) return
    closeEngine()
    setSearch({ status: 'failed' })
  }

  function stopSearch() {
    closeEngine()
    setSearch({ status: 'none' })
  }

  function closeEngine() {
    engineRef.current?.close()
    engineRef.current = null
  }

  function startNextPuzzle() {
    const now = Date.now()
    const puzzle = getNextPuzzle(collection.puzzles, now)
    setCheckTime(now)
    setAttempt(puzzle ? { puzzle, status: 'solving' } : null)
  }

  function playMove(move: PlayedMove, san: string) {
    if (attempt?.status !== 'solving') return
    const isCorrect = isCorrectMove(attempt.puzzle, move)
    saveFirstTry(isCorrect)
    setAttempt(
      isCorrect ? { ...attempt, status: 'solved' } : { ...attempt, wrongSan: san },
    )
  }

  function showAnswer() {
    if (!attempt) return
    saveFirstTry(false)
    setAttempt({ ...attempt, status: 'answerShown' })
  }

  function saveFirstTry(isSolved: boolean) {
    // A wrong move means the first try is already over.
    if (!attempt || attempt.wrongSan) return
    const updatedPuzzle = scheduleAgain(attempt.puzzle, isSolved, Date.now())
    updateCollection((previous) => ({
      ...previous,
      puzzles: previous.puzzles.map((puzzle) =>
        puzzle.id === updatedPuzzle.id ? updatedPuzzle : puzzle,
      ),
    }))
  }

  return {
    puzzles: collection.puzzles,
    dueCount: getDuePuzzles(collection.puzzles, checkTime).length,
    // Left out if it belongs to another player.
    attempt: collection.puzzles.some(({ id }) => id === attempt?.puzzle.id) ? attempt : null,
    search,
    uncheckedGameCount: uncheckedGames.length,
    findPuzzles,
    stopSearch,
    startNextPuzzle,
    playMove,
    showAnswer,
    updateDuePuzzles: () => setCheckTime(Date.now()),
    closePuzzle: () => setAttempt(null),
  }
}
