import { Chess } from 'chess.js'

export const PHASES = ['opening', 'middlegame', 'endgame'] as const
export type Phase = (typeof PHASES)[number]

// There's no official rule for where a phase ends. This goes by how many
// knights, bishops, rooks and queens are left, and by how many of them have
// left the back rank, similar to how Lichess does it.
export function getPhase(fen: string): Phase {
  const pieces = new Chess(fen).board().flat().filter((piece) => piece !== null)
  const bigPieces = pieces.filter(({ type }) => type !== 'p' && type !== 'k')
  if (bigPieces.length <= 6) return 'endgame'

  const countBackRank = (color: 'w' | 'b', rank: string) =>
    pieces.filter((piece) => piece.color === color && piece.square[1] === rank).length
  const isDeveloped = countBackRank('w', '1') < 4 || countBackRank('b', '8') < 4
  return bigPieces.length <= 10 || isDeveloped ? 'middlegame' : 'opening'
}
