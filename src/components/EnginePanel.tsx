import type { PointerEvent } from 'react'
import { ENGINE_NAME } from '../engine/StockfishEngine.ts'
import type { EngineSettings, EngineStatus } from '../engine/useEngineAnalysis.ts'
import { formatMoves, formatScore, type EngineLine } from '../engine/uci.ts'
import './EnginePanel.css'

const MIN_DEPTH = 8
const MAX_DEPTH = 24
const MAX_LINE_COUNT = 5

// Long lines are mostly guesses by the end, so only show the start of them.
const MAX_MOVES_SHOWN = 10

type EnginePanelProps = {
  fen: string
  lines: EngineLine[]
  engineStatus: EngineStatus
  isGameOver: boolean
  settings: EngineSettings
  onSettingsChange: (settings: EngineSettings) => void
}

// A focused slider uses the arrow keys itself, so let go of it after dragging.
// Then they step through the moves again.
function releaseFocus(event: PointerEvent<HTMLInputElement>) {
  event.currentTarget.blur()
}

export function EnginePanel({
  fen,
  lines,
  engineStatus,
  isGameOver,
  settings,
  onSettingsChange,
}: EnginePanelProps) {
  const reachedDepth = lines[0]?.depth ?? 0

  function getStatusText() {
    if (engineStatus === 'failed') return "The engine couldn't load. Try refreshing the page."
    if (isGameOver) return 'Game over'
    if (engineStatus === 'loading') return 'Loading the engine...'
    return `Depth ${reachedDepth} of ${settings.depth}`
  }

  return (
    <section className="engine-panel" aria-label="Engine analysis">
      <header>
        <h2>{ENGINE_NAME}</h2>
        <p>{getStatusText()}</p>
      </header>

      {/* The height is set from the line count, so the settings under the list
          don't jump around while the lines come in. */}
      <ol style={{ height: `calc(${settings.lineCount} * var(--line-height))` }}>
        {!isGameOver &&
          lines.map((line) => (
            <li key={line.rank}>
              <span className={`score ${line.score.value < 0 ? 'black' : 'white'}`}>
                {formatScore(line.score)}
              </span>
              <span className="moves">
                {formatMoves(fen, line.uciMoves.slice(0, MAX_MOVES_SHOWN))}
              </span>
            </li>
          ))}
      </ol>

      <div className="engine-settings">
        <label>
          <span>Depth</span>
          <input
            type="range"
            min={MIN_DEPTH}
            max={MAX_DEPTH}
            value={settings.depth}
            onPointerUp={releaseFocus}
            onChange={(event) =>
              onSettingsChange({ ...settings, depth: Number(event.target.value) })
            }
          />
          <output>{settings.depth}</output>
        </label>
        <label>
          <span>Lines</span>
          <input
            type="range"
            min={1}
            max={MAX_LINE_COUNT}
            value={settings.lineCount}
            onPointerUp={releaseFocus}
            onChange={(event) =>
              onSettingsChange({ ...settings, lineCount: Number(event.target.value) })
            }
          />
          <output>{settings.lineCount}</output>
        </label>
        <p>Higher depth is more accurate but takes longer.</p>
      </div>

      {/* The GPL needs the engine's license and source to be easy to find. */}
      <footer>
        <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">
          Stockfish.js source
        </a>
        {' · '}
        <a href={`${import.meta.env.BASE_URL}stockfish/LICENSE.txt`}>GPL license</a>
      </footer>
    </section>
  )
}
