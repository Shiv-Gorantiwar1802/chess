import { useMemo, useState } from 'react'
import type { PlayedMove } from './chess/moveTree.ts'
import { parsePiecePlacement } from './chess/position.ts'
import { useChessGame } from './chess/useChessGame.ts'
import type { ChesscomGame } from './chesscom/chesscomGames.ts'
import { useChesscomGames } from './chesscom/useChesscomGames.ts'
import { Chessboard } from './components/Chessboard.tsx'
import { EnginePanel } from './components/EnginePanel.tsx'
import { EvaluationBar } from './components/EvaluationBar.tsx'
import { GamesPanel } from './components/GamesPanel.tsx'
import { GameTitle } from './components/GameTitle.tsx'
import { ImportExport } from './components/ImportExport.tsx'
import { MoveList } from './components/MoveList.tsx'
import { OpeningsPanel } from './components/OpeningsPanel.tsx'
import { ReviewPanel, type Retry } from './components/ReviewPanel.tsx'
import { useEngineAnalysis, type EngineSettings } from './engine/useEngineAnalysis.ts'
import { isBadGrade } from './review/grades.ts'
import type { ReviewedMove } from './review/reviewGame.ts'
import { useGameReview } from './review/useGameReview.ts'
import { useKeyboardShortcuts } from './useKeyboardShortcuts.ts'
import './App.css'

type Tab = 'moves' | 'openings' | 'games' | 'review'

const DEFAULT_ENGINE_SETTINGS: EngineSettings = { depth: 18, lineCount: 3 }

export default function App() {
  const game = useChessGame()
  const chesscom = useChesscomGames()
  const [isFlipped, setIsFlipped] = useState(false)
  const [openTab, setOpenTab] = useState<Tab>('moves')
  const [boardKey, setBoardKey] = useState(0)
  const [engineSettings, setEngineSettings] = useState(DEFAULT_ENGINE_SETTINGS)
  const isGameOver = game.result !== undefined

  const review = useGameReview(game.gameId)
  // Set while you're looking for a better move than the one in the game.
  const [retry, setRetry] = useState<Retry | null>(null)
  const reviewedMoves = useMemo(
    () => (review.state.status === 'done' ? review.state.review.moves : []),
    [review.state],
  )
  const grades = useMemo(
    () => new Map(reviewedMoves.map((move) => [move.nodeId, move.grade])),
    [reviewedMoves],
  )
  const reviewedMove = reviewedMoves.find((move) => move.nodeId === game.currentId)
  const isReviewOpen = openTab === 'review'

  // The live engine takes a break while the review runs, and on moves that the
  // review has already checked.
  const isLiveEngineOn =
    !isGameOver &&
    !retry &&
    review.state.status !== 'running' &&
    !(isReviewOpen && reviewedMove)
  const analysis = useEngineAnalysis(game.fen, engineSettings, isLiveEngineOn)
  const isInSideLine = reviewedMoves.length > 0 && !reviewedMove && !game.isAtStart

  // Wraps the actions that change the position. A new key makes React start the
  // board over, which drops anything that only fits the old position, like a
  // selected piece, arrows or a promotion menu.
  function withBoardReset<Args extends unknown[]>(action: (...args: Args) => void) {
    return (...args: Args) => {
      setRetry(null)
      action(...args)
      setBoardKey(boardKey + 1)
    }
  }

  const goToMove = withBoardReset(game.goToMove)
  const goToStart = withBoardReset(game.goToStart)
  const goBack = withBoardReset(game.goBack)
  const goForward = withBoardReset(game.goForward)
  const goToEnd = withBoardReset(game.goToEnd)
  const flipBoard = () => setIsFlipped(!isFlipped)

  // Starts at the first move, with the player's own pieces at the bottom.
  const openChesscomGame = withBoardReset((chesscomGame: ChesscomGame) => {
    game.loadText(chesscomGame.pgn)
    game.goToStart()
    setIsFlipped(chesscomGame.playerColor === 'black')
    setOpenTab('review')
  })

  function handleBoardMove(playedMove: PlayedMove) {
    if (!retry) {
      game.playMove(playedMove)
      return
    }

    const isSameMove = (move: PlayedMove) =>
      move.from === playedMove.from &&
      move.to === playedMove.to &&
      move.promotion === playedMove.promotion
    if (retry.move.goodMoves.some(isSameMove)) {
      setRetry(null)
      game.playMove(playedMove)
    } else {
      // The move doesn't get played, so the piece goes back.
      setRetry({ ...retry, wrongMove: game.legalMoves.find(isSameMove)?.san })
    }
  }

  const showBestMove = withBoardReset(({ nodeId, bestMove }: ReviewedMove) =>
    game.playMoveFrom(game.tree.nodes[nodeId].parentId!, bestMove.san),
  )

  const startRetry = withBoardReset((move: ReviewedMove) => {
    game.goToMove(game.tree.nodes[move.nodeId].parentId!)
    setRetry({ move })
  })

  function startReview() {
    goToStart()
    review.startReview(game.getMainLine(), game.tree.headers)
  }

  const deleteCurrentMove = withBoardReset(() => {
    // The review doesn't fit anymore if the game itself changes.
    if (reviewedMove) review.clearReview()
    game.deleteCurrentMove()
  })

  function openGamesTab() {
    setOpenTab('games')
    const isFirstTime = !chesscom.loadedUsername && !chesscom.isLoading
    if (isFirstTime && chesscom.savedUsername) chesscom.searchPlayer(chesscom.savedUsername)
  }

  useKeyboardShortcuts({
    ArrowLeft: goBack,
    ArrowRight: goForward,
    ArrowUp: goToStart,
    ArrowDown: goToEnd,
    f: flipBoard,
  })

  return (
    <main>
      <EvaluationBar
        score={reviewedMove?.scoreAfter ?? analysis.latestScore}
        result={game.result}
        isFlipped={isFlipped}
      />

      <Chessboard
        key={boardKey}
        position={parsePiecePlacement(game.fen)}
        legalMoves={game.legalMoves}
        lastMove={game.lastMove}
        lastMoveGrade={retry ? undefined : reviewedMove?.grade}
        suggestedMove={
          isReviewOpen && !retry && reviewedMove && isBadGrade(reviewedMove.grade)
            ? reviewedMove.bestMove
            : undefined
        }
        checkedKingSquare={game.checkedKingSquare}
        isFlipped={isFlipped}
        onMove={handleBoardMove}
      />

      <div className="game-bar">
        {/* aria-live makes screen readers say it when it changes. */}
        <p aria-live="polite">{game.statusText}</p>
        <button type="button" aria-label="First move" title="First move (↑)" onClick={goToStart} disabled={game.isAtStart}>
          «
        </button>
        <button type="button" aria-label="Previous move" title="Previous move (←)" onClick={goBack} disabled={game.isAtStart}>
          ‹
        </button>
        <button type="button" aria-label="Next move" title="Next move (→)" onClick={goForward} disabled={game.isAtEnd}>
          ›
        </button>
        <button type="button" aria-label="Last move" title="Last move (↓)" onClick={goToEnd} disabled={game.isAtEnd}>
          »
        </button>
        <button type="button" title="Flip the board (F)" onClick={flipBoard}>
          Flip
        </button>
        <button type="button" onClick={withBoardReset(game.startNewGame)}>
          New game
        </button>
      </div>

      <div className="side-panel">
        <div className="tabs">
          <button type="button" aria-pressed={openTab === 'moves'} onClick={() => setOpenTab('moves')}>
            Moves
          </button>
          <button type="button" aria-pressed={openTab === 'openings'} onClick={() => setOpenTab('openings')}>
            Openings
          </button>
          <button type="button" aria-pressed={openTab === 'games'} onClick={openGamesTab}>
            Games
          </button>
          <button type="button" aria-pressed={isReviewOpen} onClick={() => setOpenTab('review')}>
            Review
          </button>
        </div>

        {/* The review explains the moves itself, so it only needs the engine in a
            side line. */}
        {(!isReviewOpen || isInSideLine) && (
          <EnginePanel
            fen={game.fen}
            lines={analysis.lines}
            engineStatus={analysis.engineStatus}
            isGameOver={isGameOver}
            settings={engineSettings}
            onSettingsChange={setEngineSettings}
          />
        )}

        {openTab === 'moves' && (
          <>
            <GameTitle headers={game.tree.headers} />
            <MoveList
              tree={game.tree}
              currentId={game.currentId}
              isInSideVariation={game.isInSideVariation}
              grades={grades}
              onSelect={goToMove}
              onPromote={game.promoteCurrentVariation}
              onDelete={deleteCurrentMove}
            />
            <ImportExport fen={game.fen} getPgn={game.getPgn} onLoad={withBoardReset(game.loadText)} />
          </>
        )}

        {openTab === 'openings' && (
          <OpeningsPanel
            fensSoFar={game.fensSoFar}
            onPlayMove={withBoardReset(game.playMove)}
            onOpenLine={withBoardReset(game.openLine)}
          />
        )}

        {openTab === 'games' && (
          <GamesPanel
            chesscom={chesscom}
            openGameLink={game.tree.headers.Link}
            onOpenGame={openChesscomGame}
          />
        )}

        {isReviewOpen && (
          <>
            <GameTitle headers={game.tree.headers} />
            <ReviewPanel
              state={review.state}
              tree={game.tree}
              currentId={game.currentId}
              retry={retry}
              onStart={startReview}
              onCancel={review.clearReview}
              onSelect={goToMove}
              onShowBest={showBestMove}
              onRetry={startRetry}
            />
            {reviewedMove && !retry && (
              <MoveList
                tree={game.tree}
                currentId={game.currentId}
                isInSideVariation={game.isInSideVariation}
                grades={grades}
                onSelect={goToMove}
                onPromote={game.promoteCurrentVariation}
                onDelete={deleteCurrentMove}
              />
            )}
          </>
        )}
      </div>
    </main>
  )
}
