import { useState } from 'react'
import { parsePiecePlacement } from './chess/position.ts'
import { useChessGame } from './chess/useChessGame.ts'
import { Chessboard } from './components/Chessboard.tsx'
import { EnginePanel } from './components/EnginePanel.tsx'
import { EvaluationBar } from './components/EvaluationBar.tsx'
import { useEngineAnalysis, type EngineSettings } from './engine/useEngineAnalysis.ts'
import './App.css'

const DEFAULT_ENGINE_SETTINGS: EngineSettings = { depth: 18, lineCount: 3 }

export default function App() {
  const game = useChessGame()
  const [boardKey, setBoardKey] = useState(0)
  const [engineSettings, setEngineSettings] = useState(DEFAULT_ENGINE_SETTINGS)
  const isGameOver = game.result !== undefined
  const analysis = useEngineAnalysis(game.fen, engineSettings, !isGameOver)

  // A new key makes React start the board over, which drops any half-finished
  // move, like a selected piece or an open promotion menu.
  function handleUndo() {
    game.undoMove()
    setBoardKey(boardKey + 1)
  }

  function handleNewGame() {
    game.startNewGame()
    setBoardKey(boardKey + 1)
  }

  return (
    <main>
      <EvaluationBar score={analysis.latestScore} result={game.result} />

      <Chessboard
        key={boardKey}
        position={parsePiecePlacement(game.fen)}
        legalMoves={game.legalMoves}
        lastMove={game.lastMove}
        checkedKingSquare={game.checkedKingSquare}
        onMove={game.playMove}
      />

      <div className="game-bar">
        {/* aria-live makes screen readers say it when it changes. */}
        <p aria-live="polite">{game.statusText}</p>
        <button type="button" onClick={handleUndo} disabled={!game.hasMoves}>
          Undo
        </button>
        <button type="button" onClick={handleNewGame} disabled={!game.hasMoves}>
          New game
        </button>
      </div>

      <EnginePanel
        fen={game.fen}
        lines={analysis.lines}
        engineStatus={analysis.engineStatus}
        isGameOver={isGameOver}
        settings={engineSettings}
        onSettingsChange={setEngineSettings}
      />
    </main>
  )
}
