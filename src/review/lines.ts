import type { Chess, Piece, PieceSymbol, Square } from 'chess.js'

type Direction = [fileStep: number, rankStep: number]

const STRAIGHT: Direction[] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const DIAGONAL: Direction[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]]

const LINE_DIRECTIONS: Partial<Record<PieceSymbol, Direction[]>> = {
  r: STRAIGHT,
  b: DIAGONAL,
  q: [...STRAIGHT, ...DIAGONAL],
}

export type PlacedPiece = Piece & { square: Square }

// Looks along every line that the rook, bishop or queen on this square attacks,
// and returns the pieces on each one, with the closest first. Other pieces only
// move in steps, so they get an empty list.
export function getPiecesOnLines(game: Chess, from: Square): PlacedPiece[][] {
  const directions = LINE_DIRECTIONS[game.get(from)!.type] ?? []
  return directions.map((direction) =>
    getSquaresInDirection(from, direction).flatMap((square) => {
      const piece = game.get(square)
      return piece ? [{ ...piece, square }] : []
    }),
  )
}

// If the middle square is on the straight line between the other two.
export function isBetween(middle: Square, start: Square, end: Square): boolean {
  return [...STRAIGHT, ...DIAGONAL].some((direction) => {
    const squares = getSquaresInDirection(start, direction)
    return squares.includes(end) && squares.slice(0, squares.indexOf(end)).includes(middle)
  })
}

function getSquaresInDirection(from: Square, [fileStep, rankStep]: Direction): Square[] {
  const squares: Square[] = []
  let file = from.charCodeAt(0) - 'a'.charCodeAt(0) + fileStep
  let rank = Number(from[1]) + rankStep

  while (file >= 0 && file < 8 && rank >= 1 && rank <= 8) {
    squares.push(`${'abcdefgh'[file]}${rank}` as Square)
    file += fileStep
    rank += rankStep
  }
  return squares
}
