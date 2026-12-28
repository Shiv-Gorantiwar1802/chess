import { useState } from 'react'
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
import { useEngineAnalysis, type EngineSettings } from './engine/useEngineAnalysis.ts'
import { useKeyboardShortcuts } from './useKeyboardShortcuts.ts'
import './App.css'

type Tab = 'moves' | 'openings' | 'games'

const DEFAULT_ENGINE_SETTINGS: EngineSettings = { depth: 18, lineCount: 3 }

export default function App() {
  const game = useChessGame()
  const chesscom = useChesscomGames()
  const [isFlipped, setIsFlipped] = useState(false)
  const [openTab, setOpenTab] = useState<Tab>('moves')
  const [boardKey, setBoardKey] = useState(0)
  const [engineSettings, setEngineSettings] = useState(DEFAULT_ENGINE_SETTINGS)
  const isGameOver = game.result !== undefined
  const analysis = useEngineAnalysis(game.fen, engineSettings, !isGameOver)

  // Wraps the actions that change the position. A new key makes React start the
  // board over, which drops anything that only fits the old position, like a
  // selected piece, arrows or a promotion menu.
  function withBoardReset<Args extends unknown[]>(action: (...args: Args) => void) {
    return (...args: Args) => {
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
    setOpenTab('moves')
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
        score={analysis.latestScore}
        result={game.result}
        isFlipped={isFlipped}
      />

      <Chessboard
        key={boardKey}
        position={parsePiecePlacement(game.fen)}
        legalMoves={game.legalMoves}
        lastMove={game.lastMove}
        checkedKingSquare={game.checkedKingSquare}
        isFlipped={isFlipped}
        onMove={game.playMove}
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
        <EnginePanel
          fen={game.fen}
          lines={analysis.lines}
          engineStatus={analysis.engineStatus}
          isGameOver={isGameOver}
          settings={engineSettings}
          onSettingsChange={setEngineSettings}
        />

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
        </div>

        {openTab === 'moves' && (
          <>
            <GameTitle headers={game.tree.headers} />
            <MoveList
              tree={game.tree}
              currentId={game.currentId}
              isInSideVariation={game.isInSideVariation}
              onSelect={goToMove}
              onPromote={game.promoteCurrentVariation}
              onDelete={withBoardReset(game.deleteCurrentMove)}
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
      </div>
    </main>
  )
}
