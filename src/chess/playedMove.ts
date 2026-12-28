import type { Move, PieceSymbol, Square } from 'chess.js'

// The parts of a chess.js move that are needed to play it again.
export type PlayedMove = {
  from: Square
  to: Square
  promotion?: PieceSymbol
}

export function toPlayedMove({ from, to, promotion }: Move): PlayedMove {
  return { from, to, promotion }
}
