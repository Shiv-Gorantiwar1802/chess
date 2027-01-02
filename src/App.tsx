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
import { GameControls } from './components/GameControls.tsx'
import { Icon } from './components/Icon.tsx'
import { ImportExport } from './components/ImportExport.tsx'
import { MoveList } from './components/MoveList.tsx'
import { OpeningsPanel } from './components/OpeningsPanel.tsx'
import { PlayerStrip } from './components/PlayerStrip.tsx'
import { PuzzleBoard } from './components/PuzzleBoard.tsx'
import { PuzzlePanel } from './components/PuzzlePanel.tsx'
import { ReviewPanel, type Retry } from './components/ReviewPanel.tsx'
import { useEngineAnalysis, type EngineSettings } from './engine/useEngineAnalysis.ts'
import type { Puzzle } from './puzzles/puzzles.ts'
import { usePuzzles } from './puzzles/usePuzzles.ts'
import { isBadGrade } from './review/grades.ts'
import type { ReviewedMove } from './review/reviewGame.ts'
import { useGameReview } from './review/useGameReview.ts'
import { useKeyboardShortcuts } from './useKeyboardShortcuts.ts'
import './App.css'

type Tab = 'moves' | 'openings' | 'games' | 'review' | 'puzzles'

const TABS: { tab: Tab; label: string }[] = [
  { tab: 'moves', label: 'Moves' },
  { tab: 'openings', label: 'Openings' },
  { tab: 'games', label: 'Games' },
  { tab: 'review', label: 'Review' },
  { tab: 'puzzles', label: 'Puzzles' },
]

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

  const puzzles = usePuzzles(chesscom.loadedUsername ?? chesscom.savedUsername, chesscom.games)
  const isPuzzleTabOpen = openTab === 'puzzles'
  const isPuzzleOnBoard = isPuzzleTabOpen && puzzles.attempt !== null

  // The live engine takes a break during puzzles, while the review runs, and on
  // moves that the review has already checked.
  const isLiveEngineOn =
    !isGameOver &&
    !isPuzzleTabOpen &&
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

  // Puts the puzzle on the normal board, where the engine is on.
  const analyzePuzzle = withBoardReset((puzzle: Puzzle) => {
    game.loadText(puzzle.fen)
    setIsFlipped(puzzle.playerColor === 'b')
    setOpenTab('moves')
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

  function showTab(tab: Tab) {
    setOpenTab(tab)
    if (tab === 'puzzles') puzzles.updateDuePuzzles()
    // Looks up the last username by itself the first time the games are needed.
    const isFirstTime = !chesscom.loadedUsername && !chesscom.isLoading
    const needsGames = tab === 'games' || tab === 'puzzles'
    if (needsGames && isFirstTime && chesscom.savedUsername) {
      chesscom.searchPlayer(chesscom.savedUsername)
    }
  }

  const gameShortcuts = {
    ArrowLeft: goBack,
    ArrowRight: goForward,
    ArrowUp: goToStart,
    ArrowDown: goToEnd,
    f: flipBoard,
  }
  useKeyboardShortcuts(isPuzzleOnBoard ? {} : gameShortcuts)

  const topColor = isFlipped ? 'w' : 'b'
  const bottomColor = isFlipped ? 'b' : 'w'

  return (
    <main>
      {isPuzzleOnBoard ? (
        <PuzzleBoard
          key={puzzles.attempt!.puzzle.id}
          attempt={puzzles.attempt!}
          onMove={puzzles.playMove}
        />
      ) : (
        <>
          {/* aria-live makes screen readers say it when it changes. */}
          <p className="visually-hidden" aria-live="polite">
            {game.statusText}
          </p>

          <PlayerStrip
            className="top-player"
            color={topColor}
            headers={game.tree.headers}
            status={game.sideToMove === topColor ? game.statusText : undefined}
          />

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

          <PlayerStrip
            className="bottom-player"
            color={bottomColor}
            headers={game.tree.headers}
            status={game.sideToMove === bottomColor ? game.statusText : undefined}
          />
        </>
      )}

      <div className="side-panel">
        <div className="tabs">
          {TABS.map(({ tab, label }) => (
            <button key={tab} type="button" aria-pressed={openTab === tab} onClick={() => showTab(tab)}>
              <Icon name={tab} />
              {label}
            </button>
          ))}
        </div>

        {/* The review explains the moves itself, so it only needs the engine in a
            side line. */}
        {!isPuzzleTabOpen && (!isReviewOpen || isInSideLine) && (
          <EnginePanel
            fen={game.fen}
            lines={analysis.lines}
            engineStatus={analysis.engineStatus}
            isGameOver={isGameOver}
            settings={engineSettings}
            onSettingsChange={setEngineSettings}
          />
        )}

        <div className="tab-content">
          {openTab === 'moves' && (
            <>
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
              {reviewedMoves.length > 0 && !retry && !game.isAtStart && (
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

          {isPuzzleTabOpen && (
            <PuzzlePanel
              puzzles={puzzles}
              chesscom={chesscom}
              onOpenGames={() => showTab('games')}
              onAnalyze={analyzePuzzle}
            />
          )}
        </div>

        {!isPuzzleTabOpen && (
          <GameControls
            isAtStart={game.isAtStart}
            isAtEnd={game.isAtEnd}
            onStart={goToStart}
            onBack={goBack}
            onForward={goForward}
            onEnd={goToEnd}
            onFlip={flipBoard}
            onNewGame={withBoardReset(game.startNewGame)}
          />
        )}
      </div>
    </main>
  )
}
