import type { Color } from 'chess.js'
import './PlayerStrip.css'

// What each side gets for a result, like the "1" and "0" in 1-0.
const POINTS: Record<string, Record<Color, string>> = {
  '1-0': { w: '1', b: '0' },
  '0-1': { w: '0', b: '1' },
  '1/2-1/2': { w: '½', b: '½' },
}

type PlayerStripProps = {
  color: Color
  className: string
  // The info at the top of the PGN.
  headers: Record<string, string>
  // Like "White to move". Only the player whose turn it is gets one.
  status?: string
}

// The row above or below the board that says who's playing on that side.
export function PlayerStrip({ color, className, headers, status }: PlayerStripProps) {
  const isWhite = color === 'w'
  const name = getKnownValue(isWhite ? headers.White : headers.Black)
  const rating = getKnownValue(isWhite ? headers.WhiteElo : headers.BlackElo)
  const points = POINTS[headers.Result]?.[color]

  return (
    <div className={`player-strip ${className}`}>
      <span className={`player-color ${isWhite ? 'white' : 'black'}`} />
      <strong>{name ?? (isWhite ? 'White' : 'Black')}</strong>
      {name && rating && <span className="player-rating">{rating}</span>}
      {status && <span className="player-status">{status}</span>}
      {points && <span className="player-points">{points}</span>}
    </div>
  )
}

// PGNs use a question mark for anything that isn't known.
function getKnownValue(value?: string): string | undefined {
  return value && value !== '?' ? value : undefined
}
