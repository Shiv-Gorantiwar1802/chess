import { useState, type SubmitEvent } from 'react'
import type { ChesscomGame } from '../chesscom/chesscomGames.ts'
import type { useChesscomGames } from '../chesscom/useChesscomGames.ts'
import './GamesPanel.css'

const OUTCOME_LABELS = { won: 'Won', lost: 'Lost', drew: 'Draw' }

type GamesPanelProps = {
  chesscom: ReturnType<typeof useChesscomGames>
  // The link in the PGN that's on the board. Only chess.com games have one.
  openGameLink?: string
  onOpenGame: (game: ChesscomGame) => void
}

export function GamesPanel({ chesscom, openGameLink, onOpenGame }: GamesPanelProps) {
  const { games, loadedUsername, isLoading, errorMessage } = chesscom
  const [username, setUsername] = useState(loadedUsername ?? chesscom.savedUsername)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (username.trim()) chesscom.searchPlayer(username.trim())
  }

  function getMessage() {
    if (errorMessage) return errorMessage
    if (isLoading) return 'Loading games...'
    if (!loadedUsername) return 'Type a username to see their finished games.'
    if (games.length === 0) return 'No finished games to show.'
    return `${games.length} newest games`
  }

  return (
    <section className="games-panel" aria-label="Chess.com games">
      <form onSubmit={handleSubmit}>
        <input
          className="text-field"
          value={username}
          placeholder="Chess.com username"
          aria-label="Chess.com username"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setUsername(event.target.value)}
        />
        <button type="submit" className="button" disabled={isLoading}>
          Find
        </button>
      </form>
      <p aria-live="polite">{getMessage()}</p>

      <ul>
        {games.map((game) => (
          <li key={game.url}>
            <button
              type="button"
              aria-current={isOpenGame(game, openGameLink)}
              onClick={() => onOpenGame(game)}
            >
              <span className={`player-color ${game.playerColor}`} title={`Played ${game.playerColor}`} />
              <span className="opponent">
                <strong>{game.opponent.username}</strong> {game.opponent.rating}
              </span>
              <span className={`outcome ${game.outcome}`}>{OUTCOME_LABELS[game.outcome]}</span>
              <span className="details">
                {game.timeClass} {game.timeControl}
                {game.ending && `, ${game.ending}`}
              </span>
              <span className="date">{formatDate(game.endDate)}</span>
            </button>
          </li>
        ))}
        {chesscom.hasOlderGames && (
          <li>
            <button
              type="button"
              className="button older-games"
              disabled={isLoading}
              onClick={chesscom.loadOlderGames}
            >
              {isLoading ? 'Loading...' : 'Load older games'}
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}

// Looks in the PGN because older games have a different link there than in `url`.
function isOpenGame(game: ChesscomGame, openGameLink?: string): boolean {
  return openGameLink !== undefined && game.pgn.includes(`[Link "${openGameLink}"]`)
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
