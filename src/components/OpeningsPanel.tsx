import { useState } from 'react'
import type { NamedOpening, OpeningMove } from '../openings/openingsData.ts'
import { useNamedOpenings, useOpeningMoves } from '../openings/useOpenings.ts'
import './OpeningsPanel.css'

const MAX_SEARCH_RESULTS = 30

type OpeningsPanelProps = {
  // Every position from the start of the game to the one on the board.
  fensSoFar: string[]
  onPlayMove: (san: string) => void
  onOpenLine: (moves: string) => void
}

export function OpeningsPanel({ fensSoFar, onPlayMove, onOpenLine }: OpeningsPanelProps) {
  const [searchText, setSearchText] = useState('')
  const { openings, findCurrentOpening } = useNamedOpenings()
  const { moves, isLoading, hasFailed } = useOpeningMoves(fensSoFar[fensSoFar.length - 1])

  const currentOpening = findCurrentOpening(fensSoFar)
  const totalGameCount = moves.reduce((total, move) => total + move.gameCount, 0)

  function handleOpenLine(opening: NamedOpening) {
    onOpenLine(opening.moves)
    setSearchText('')
  }

  function getMessage() {
    if (hasFailed) return "The openings couldn't load. Check your connection."
    if (isLoading) return 'Loading...'
    if (moves.length === 0) return 'No more games from here. This is the end of the database.'
    return `${totalGameCount.toLocaleString('en-US')} games`
  }

  return (
    <section className="openings-panel" aria-label="Openings">
      <input
        className="text-field"
        type="search"
        value={searchText}
        placeholder="Search, like Najdorf or B90"
        aria-label="Search openings"
        onChange={(event) => setSearchText(event.target.value)}
      />

      {searchText.trim() ? (
        <SearchResults
          openings={findOpenings(openings, searchText)}
          onSelect={handleOpenLine}
        />
      ) : (
        <>
          <h3>
            {currentOpening
              ? `${currentOpening.code} ${currentOpening.name}`
              : 'Starting position'}
          </h3>
          <p>{getMessage()}</p>
          <ul>
            {moves.map((move) => (
              <li key={move.san}>
                <button type="button" onClick={() => onPlayMove(move.san)}>
                  <strong>{move.san}</strong>
                  <span className="share">
                    {formatPercent(move.gameCount / totalGameCount)}
                  </span>
                  <span className="game-count">
                    {move.gameCount.toLocaleString('en-US')}
                  </span>
                  <ResultBar move={move} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <footer>
        Games from{' '}
        <a href="https://database.lichess.org/#broadcasts">Lichess broadcasts</a>,{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
      </footer>
    </section>
  )
}

type SearchResultsProps = {
  openings: NamedOpening[]
  onSelect: (opening: NamedOpening) => void
}

function SearchResults({ openings, onSelect }: SearchResultsProps) {
  if (openings.length === 0) return <p>No openings match that.</p>

  return (
    <ul className="search-results">
      {openings.map((opening) => (
        <li key={opening.moves}>
          <button type="button" onClick={() => onSelect(opening)}>
            <strong>
              {opening.code} {opening.name}
            </strong>
            <span>{opening.moves}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// How often White won, it was a draw, and Black won.
function ResultBar({ move }: { move: OpeningMove }) {
  const parts = [
    { name: 'white', label: 'White wins', share: move.whiteWins / move.gameCount },
    { name: 'draw', label: 'draws', share: move.draws / move.gameCount },
    { name: 'black', label: 'Black wins', share: move.blackWins / move.gameCount },
  ]
  const description = parts
    .map(({ label, share }) => `${formatPercent(share)} ${label}`)
    .join(', ')

  return (
    <span className="result-bar" role="img" aria-label={description} title={description}>
      {parts.map(({ name, share }) => (
        <span key={name} className={name} style={{ width: `${share * 100}%` }}>
          {/* Smaller parts don't have room for the number. */}
          {share >= 0.2 && formatPercent(share)}
        </span>
      ))}
    </span>
  )
}

// Every word has to match, so "sicilian najdorf" finds the right one.
function findOpenings(openings: NamedOpening[], searchText: string): NamedOpening[] {
  const words = simplifyText(searchText).split(/\s+/).filter(Boolean)
  return openings
    .filter((opening) => {
      const text = simplifyText(`${opening.code} ${opening.name}`)
      return words.every((word) => text.includes(word))
    })
    .slice(0, MAX_SEARCH_RESULTS)
}

// Removes accents and apostrophes, so "grunfeld" finds "Grünfeld".
function simplifyText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
}

function formatPercent(share: number): string {
  const percent = Math.round(share * 100)
  return percent === 0 && share > 0 ? '<1%' : `${percent}%`
}
