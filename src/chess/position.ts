export type PieceColor = 'white' | 'black'
export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king'

export type Piece = {
  color: PieceColor
  type: PieceType
}

// 8 rows of 8 squares, where null is an empty square. Row 0 is rank 8, so the
// rows are in the same order as they show up on the screen.
export type BoardPosition = (Piece | null)[][]

// FEN is the standard way to write a chess position as text.
export const STARTING_POSITION_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const PIECE_TYPE_BY_LETTER: Record<string, PieceType> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

// Only reads the first part of the FEN, which says where the pieces are. The
// rest (whose turn it is, castling, etc.) isn't needed to draw the board.
export function parsePiecePlacement(fen: string): BoardPosition {
  const piecePlacement = fen.split(' ')[0]
  const position = piecePlacement.split('/').map(parseRank)

  if (position.length !== 8 || position.some((rank) => rank.length !== 8)) {
    throw new Error(`Invalid FEN, the board is not 8x8: ${fen}`)
  }
  return position
}

function parseRank(rankText: string): (Piece | null)[] {
  const squares: (Piece | null)[] = []

  for (const character of rankText) {
    // A number means that many empty squares in a row.
    if (/[1-8]/.test(character)) {
      const emptySquareCount = Number(character)
      squares.push(...Array<null>(emptySquareCount).fill(null))
      continue
    }

    const letter = character.toLowerCase()
    const type = PIECE_TYPE_BY_LETTER[letter]
    if (!type) {
      throw new Error(`Invalid FEN, unknown piece: ${character}`)
    }

    // Uppercase letters are white pieces and lowercase letters are black.
    squares.push({ color: character === letter ? 'black' : 'white', type })
  }

  return squares
}
