import { useState, type CSSProperties, type PointerEvent } from 'react'
import { ENGINE_NAME } from '../engine/StockfishEngine.ts'
import type { EngineSettings, EngineStatus } from '../engine/useEngineAnalysis.ts'
import { formatMoves, formatScore, type EngineLine } from '../engine/uci.ts'
import { Icon } from './Icon.tsx'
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
  const [areSettingsOpen, setAreSettingsOpen] = useState(false)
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
        <button
          type="button"
          className="quiet-button"
          aria-label="Engine settings"
          title="Engine settings"
          aria-expanded={areSettingsOpen}
          onClick={() => setAreSettingsOpen(!areSettingsOpen)}
        >
          <Icon name="settings" size={18} />
        </button>
      </header>

      {areSettingsOpen && (
        <div className="engine-settings">
          <SettingSlider
            label="Depth"
            min={MIN_DEPTH}
            max={MAX_DEPTH}
            value={settings.depth}
            onChange={(depth) => onSettingsChange({ ...settings, depth })}
          />
          <SettingSlider
            label="Lines"
            min={1}
            max={MAX_LINE_COUNT}
            value={settings.lineCount}
            onChange={(lineCount) => onSettingsChange({ ...settings, lineCount })}
          />
          {/* The GPL needs the engine's license and source to be easy to find. */}
          <p>
            <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">
              Stockfish.js source
            </a>
            {' · '}
            <a href={`${import.meta.env.BASE_URL}stockfish/LICENSE.txt`}>GPL license</a>
          </p>
        </div>
      )}

      {/* The height is set from the line count, so the things under the list
          don't jump around while the lines come in. */}
      <ol style={{ height: `calc(${settings.lineCount} * var(--line-height))` }}>
        {!isGameOver &&
          lines.map((line) => {
            const moves = formatMoves(fen, line.uciMoves.slice(0, MAX_MOVES_SHOWN))
            return (
              <li key={line.rank} title={moves}>
                <span className={`score ${line.score.value < 0 ? 'black' : 'white'}`}>
                  {formatScore(line.score)}
                </span>
                <span className="moves">{moves}</span>
              </li>
            )
          })}
      </ol>
    </section>
  )
}

type SettingSliderProps = {
  label: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
}

function SettingSlider({ label, min, max, value, onChange }: SettingSliderProps) {
  // The CSS colors the track up to here.
  const filledShare = ((value - min) / (max - min)) * 100
  return (
    <label>
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        style={{ '--filled-share': `${filledShare}%` } as CSSProperties}
        onPointerUp={releaseFocus}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>{value}</output>
    </label>
  )
}
