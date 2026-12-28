import { useEffect, useRef, useState } from 'react'
import type { MoveNode } from '../chess/moveTree.ts'
import { StockfishEngine } from '../engine/StockfishEngine.ts'
import { reviewGame, type GameReview } from './reviewGame.ts'

export type ReviewState =
  | { status: 'none' }
  | { status: 'running'; checkedCount: number; totalCount: number }
  | { status: 'done'; review: GameReview }
  | { status: 'failed' }

// Pass the id of the current game, so the review gets dropped when it changes.
export function useGameReview(gameId: number) {
  const [state, setState] = useState<ReviewState>({ status: 'none' })
  // The review has its own engine, so it doesn't mix with the live analysis.
  const engineRef = useRef<StockfishEngine | null>(null)
  const [reviewedGameId, setReviewedGameId] = useState(gameId)

  useEffect(() => closeEngine, [gameId])

  async function startReview(path: MoveNode[], headers: Record<string, string>) {
    clearReview()
    setReviewedGameId(gameId)
    const totalCount = path.length
    setState({ status: 'running', checkedCount: 0, totalCount })

    const engine = new StockfishEngine(
      () => {},
      () => fail(engine),
    )
    engineRef.current = engine

    try {
      const review = await reviewGame(path, headers, engine, (checkedCount) => {
        if (engineRef.current !== engine) return
        setState({ status: 'running', checkedCount, totalCount })
      })
      // It could have been canceled in the meantime.
      if (engineRef.current !== engine) return
      closeEngine()
      setState({ status: 'done', review })
    } catch {
      fail(engine)
    }
  }

  function fail(engine: StockfishEngine) {
    if (engineRef.current !== engine) return
    closeEngine()
    setState({ status: 'failed' })
  }

  function closeEngine() {
    engineRef.current?.close()
    engineRef.current = null
  }

  // Also stops a review that is still running.
  function clearReview() {
    closeEngine()
    setState({ status: 'none' })
  }

  const isSameGame = reviewedGameId === gameId
  return {
    state: isSameGame ? state : ({ status: 'none' } as const),
    startReview,
    clearReview,
  }
}
