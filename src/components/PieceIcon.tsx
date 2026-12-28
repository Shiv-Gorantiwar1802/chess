import type { Piece, PieceColor, PieceType } from '../chess/position.ts'

type PieceShape = {
  outline: string
  // The right side of the piece, which is drawn darker like it's in shadow.
  shadow: string
  // Small marks on top, like the knight's eye.
  details?: string
}

// One line per part of the piece, from the base up.
const joinPaths = (...parts: string[]) => parts.join('')

// SVG paths on a 48x48 grid.
const PIECE_SHAPES: Record<PieceType, PieceShape> = {
  pawn: {
    outline: joinPaths(
      'M16 37.5h16a2.75 2.75 0 0 1 0 5.5H16a2.75 2.75 0 0 1 0-5.5z',
      'M17 37.5C20 34.5 21 31 21 27h6c0 4 1 7.5 4 10.5z',
      'M19 24h10a1.5 1.5 0 0 1 0 3H19a1.5 1.5 0 0 1 0-3z',
      'M24 10a7 7 0 0 1 0 14a7 7 0 0 1 0-14z',
    ),
    shadow: joinPaths(
      'M29 37.5h3a2.75 2.75 0 0 1 0 5.5h-3z',
      'M25 27h2c0 4 1 7.5 4 10.5h-4C25.5 34 25 31 25 27z',
      'M27 24h2a1.5 1.5 0 0 1 0 3h-2z',
      'M26 10.3A7 7 0 0 1 26 23.7A10 10 0 0 0 26 10.3z',
    ),
  },
  knight: {
    outline: joinPaths(
      'M14.5 37.5h19a2.75 2.75 0 0 1 0 5.5h-19a2.75 2.75 0 0 1 0-5.5z',
      'M15 37.5C15.5 32 17.5 29.5 20.5 27C22 25.7 22.5 24.5 22.5 23.2C20.5 24.8 18.3 25 16.8 26.2C15.5 27.2 13.8 27 12.8 25.6C11.8 24.2 12 22.8 12.8 21.5C14.5 18.8 15.5 15.5 18 12.8C18.3 10.8 18.6 9 19.4 7.2C21 8 22.2 9 23 10.2C30 11 34 17 34 25C34 30 33.5 34 33 37.5z',
    ),
    shadow: joinPaths(
      'M30 37.5h3.5a2.75 2.75 0 0 1 0 5.5H30z',
      'M23 10.2C30 11 34 17 34 25C34 30 33.5 34 33 37.5h-4.5C30.5 28 30.5 16 23 10.2z',
    ),
    details:
      'M20 14.8a1.2 1.2 0 0 1 0 2.4a1.2 1.2 0 0 1 0-2.4z',
  },
  bishop: {
    outline: joinPaths(
      'M14.5 37.5h19a2.75 2.75 0 0 1 0 5.5h-19a2.75 2.75 0 0 1 0-5.5z',
      'M16.5 37.5C20 34.5 21 31 21 27h6c0 4 1 7.5 4.5 10.5z',
      'M19 24h10a1.5 1.5 0 0 1 0 3H19a1.5 1.5 0 0 1 0-3z',
      'M24 8C28.5 11 31.5 15 31.5 18.5C31.5 21.5 30 23 28.5 24h-9C18 23 16.5 21.5 16.5 18.5C16.5 15 19.5 11 24 8z',
      'M24 3.6a2.2 2.2 0 0 1 0 4.4a2.2 2.2 0 0 1 0-4.4z',
    ),
    shadow: joinPaths(
      'M30 37.5h3.5a2.75 2.75 0 0 1 0 5.5H30z',
      'M25 27h2c0 4 1 7.5 4.5 10.5H27C25.5 34 25 31 25 27z',
      'M27 24h2a1.5 1.5 0 0 1 0 3h-2z',
      'M25.5 9C29.5 12 31.5 15 31.5 18.5C31.5 21.5 30 23 28.5 24h-3C28.5 20 28.5 14 25.5 9z',
    ),
    details:
      'M22.6 17.2l3.6-4.4a.9.9 0 0 1 1.4 1.1l-3.6 4.4a.9.9 0 0 1-1.4-1.1z',
  },
  rook: {
    outline: joinPaths(
      'M14.5 37.5h19a2.75 2.75 0 0 1 0 5.5h-19a2.75 2.75 0 0 1 0-5.5z',
      'M16 37.5C18 33 18.5 28 18.5 22h11c0 6 .5 11 2.5 15.5z',
      'M14.5 11H18v3h3.7v-3h4.6v3H30v-3h3.5a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2v-8a1 1 0 0 1 1-1z',
    ),
    shadow: joinPaths(
      'M30 37.5h3.5a2.75 2.75 0 0 1 0 5.5H30z',
      'M27 22h2.5c0 6 .5 11 2.5 15.5h-3.5C27.3 33 27 28 27 22z',
      'M30 11h3.5a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H30z',
    ),
  },
  queen: {
    outline: joinPaths(
      'M14.5 37.5h19a2.75 2.75 0 0 1 0 5.5h-19a2.75 2.75 0 0 1 0-5.5z',
      'M15.5 37.5C19 34 20 31 20 27h8c0 4 1 7 4.5 10.5z',
      'M17.5 24h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3z',
      'M17.5 24C16.5 19 14 14.5 11 11.5C14 13.5 16.5 15 19 15.5C21 13.5 23 10.5 24 8C25 10.5 27 13.5 29 15.5C31.5 15 34 13.5 37 11.5C34 14.5 31.5 19 30.5 24z',
      'M24 3.6a2.2 2.2 0 0 1 0 4.4a2.2 2.2 0 0 1 0-4.4z',
      'M10.5 7.3a2.2 2.2 0 0 1 0 4.4a2.2 2.2 0 0 1 0-4.4z',
      'M37.5 7.3a2.2 2.2 0 0 1 0 4.4a2.2 2.2 0 0 1 0-4.4z',
    ),
    shadow: joinPaths(
      'M30 37.5h3.5a2.75 2.75 0 0 1 0 5.5H30z',
      'M26 27h2c0 4 1 7 4.5 10.5H28C26.5 34 26 31 26 27z',
      'M28 24h2.5a1.5 1.5 0 0 1 0 3H28z',
      'M29 15.5C31.5 15 34 13.5 37 11.5C34 14.5 31.5 19 30.5 24H27C28 21 28.7 18 29 15.5z',
    ),
  },
  king: {
    outline: joinPaths(
      'M14.5 37.5h19a2.75 2.75 0 0 1 0 5.5h-19a2.75 2.75 0 0 1 0-5.5z',
      'M15.5 37.5C19 34 20 31 20 27h8c0 4 1 7 4.5 10.5z',
      'M17.5 24h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3z',
      'M17.5 24C16.5 20 15 17 14 14.5a1.5 1.5 0 0 1 1.4-2h17.2a1.5 1.5 0 0 1 1.4 2C33 17 31.5 20 30.5 24z',
      'M17 12.5C18.5 10 21 8.8 24 8.8C27 8.8 29.5 10 31 12.5z',
      'M22.8 8.8V6.3h-1.6a1.2 1.2 0 0 1 0-2.4h1.6V2.3a1.2 1.2 0 0 1 2.4 0v1.6h1.6a1.2 1.2 0 0 1 0 2.4h-1.6v2.5z',
    ),
    shadow: joinPaths(
      'M30 37.5h3.5a2.75 2.75 0 0 1 0 5.5H30z',
      'M26 27h2c0 4 1 7 4.5 10.5H28C26.5 34 26 31 26 27z',
      'M28 24h2.5a1.5 1.5 0 0 1 0 3H28z',
      'M29.5 12.5h3.1a1.5 1.5 0 0 1 1.4 2C33 17 31.5 20 30.5 24H27C28.2 20 29 16.5 29.5 12.5z',
    ),
  },
}

const PIECE_COLORS: Record<
  PieceColor,
  { fill: string; shadow: string; outline: string; details: string }
> = {
  white: { fill: '#f4f1e9', shadow: '#d5d1c8', outline: '#33363e', details: '#33363e' },
  black: { fill: '#3f434d', shadow: '#33363f', outline: '#1b1d22', details: '#d5d1c8' },
}

type PieceIconProps = {
  piece: Piece
}

export function PieceIcon({ piece }: PieceIconProps) {
  const shape = PIECE_SHAPES[piece.type]
  const colors = PIECE_COLORS[piece.color]

  return (
    <svg
      className="piece-icon"
      viewBox="1.5 0 45 45"
      role="img"
      aria-label={`${piece.color} ${piece.type}`}
    >
      <path d={shape.outline} fill={colors.fill} />
      <path d={shape.shadow} fill={colors.shadow} />
      {shape.details && <path d={shape.details} fill={colors.details} />}
      {/* The lines go last so the shadow doesn't cover half of them. */}
      <path
        d={shape.outline}
        fill="none"
        stroke={colors.outline}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </svg>
  )
}
