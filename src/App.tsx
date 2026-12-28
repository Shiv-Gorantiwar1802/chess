import { useState } from 'react'
import { parsePiecePlacement } from './chess/position.ts'
import { useChessGame } from './chess/useChessGame.ts'
import { Chessboard } from './components/Chessboard.tsx'
import { EnginePanel } from './components/EnginePanel.tsx'
import { EvaluationBar } from './components/EvaluationBar.tsx'
import { ImportExport } from './components/ImportExport.tsx'
import { MoveList } from './components/MoveList.tsx'
import { OpeningsPanel } from './components/OpeningsPanel.tsx'
import { useEngineAnalysis, type EngineSettings } from './engine/useEngineAnalysis.ts'
import { useKeyboardShortcuts } from './useKeyboardShortcuts.ts'
import './App.css'

const DEFAULT_ENGINE_SETTINGS: EngineSettings = { depth: 18, lineCount: 3 }

export default function App() {
  const game = useChessGame()
  const [isFlipped, setIsFlipped] = useState(false)
  const [openTab, setOpenTab] = useState<'moves' | 'openings'>('moves')
  const [boardKey, setBoardKey] = useState(0)
  const [engineSettings, setEngineSettings] = useState(DEFAULT_ENGINE_SETTINGS)
  const isGameOver = game.result !== undefined
  const analysis = useEngineAnalysis(game.fen, engineSettings, !isGameOver)

  const lastMoveIndex = game.allMoves.length
  const isAtStart = game.moveIndex === 0
  const isAtEnd = game.moveIndex === lastMoveIndex

  // A new key makes React start the board over, which drops anything that only
  // fits the old position, like a selected piece, arrows or a promotion menu.
  const resetBoard = () => setBoardKey(boardKey + 1)

  function goToMove(moveIndex: number) {
    game.goToMove(moveIndex)
    resetBoard()
  }

  function handleNewGame() {
    game.startNewGame()
    resetBoard()
  }

  function handleLoad(text: string) {
    game.loadText(text)
    resetBoard()
  }

  function handlePlayMoveByName(name: string) {
    game.playMoveByName(name)
    resetBoard()
  }

  const goToStart = () => goToMove(0)
  const goBack = () => goToMove(game.moveIndex - 1)
  const goForward = () => goToMove(game.moveIndex + 1)
  const goToEnd = () => goToMove(lastMoveIndex)
  const flipBoard = () => setIsFlipped(!isFlipped)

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
        <button type="button" aria-label="First move" title="First move (↑)" onClick={goToStart} disabled={isAtStart}>
          «
        </button>
        <button type="button" aria-label="Previous move" title="Previous move (←)" onClick={goBack} disabled={isAtStart}>
          ‹
        </button>
        <button type="button" aria-label="Next move" title="Next move (→)" onClick={goForward} disabled={isAtEnd}>
          ›
        </button>
        <button type="button" aria-label="Last move" title="Last move (↓)" onClick={goToEnd} disabled={isAtEnd}>
          »
        </button>
        <button type="button" title="Flip the board (F)" onClick={flipBoard}>
          Flip
        </button>
        <button type="button" onClick={handleNewGame}>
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
        </div>

        {openTab === 'moves' ? (
          <>
            <MoveList moves={game.allMoves} moveIndex={game.moveIndex} onSelect={goToMove} />
            <ImportExport fen={game.fen} getPgn={game.getPgn} onLoad={handleLoad} />
          </>
        ) : (
          <OpeningsPanel
            fensSoFar={game.fensSoFar}
            onPlayMove={handlePlayMoveByName}
            onOpenLine={handleLoad}
          />
        )}
      </div>
    </main>
  )
}
