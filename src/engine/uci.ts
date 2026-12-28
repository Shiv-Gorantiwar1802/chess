import { Chess } from 'chess.js'

// Scores are always from White's side, so a negative number is good for Black.
export type Score =
  | { type: 'centipawns'; value: number }
  // How many moves until checkmate.
  | { type: 'mate'; value: number }

export type EngineLine = {
  // 1 is the best line, 2 the second best, and so on.
  rank: number
  depth: number
  score: Score
  // Moves the way the engine writes them, like "e2e4" or "e7e8q".
  uciMoves: string[]
}

// Stockfish talks in a text format called UCI. While it thinks it sends lines
// like this one, where "multipv" is the rank and "pv" is the list of moves:
//   info depth 12 multipv 1 score cp 31 nodes 70353 pv e2e4 e7e6 d2d4
export function parseInfoLine(text: string, isWhiteToMove: boolean): EngineLine | null {
  // A "bound" score is only a rough guess, and a better one always follows.
  if (!text.startsWith('info depth') || text.includes('bound')) return null

  const match = text.match(/^info depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)$/)
  if (!match) return null
  const [, depth, rank, scoreType, scoreValue, moves] = match

  // The engine scores from the side of whoever is moving.
  const value = isWhiteToMove ? Number(scoreValue) : -Number(scoreValue)

  return {
    rank: Number(rank),
    depth: Number(depth),
    score: { type: scoreType === 'cp' ? 'centipawns' : 'mate', value },
    uciMoves: moves.trim().split(' '),
  }
}

export function formatScore(score: Score, decimals = 2): string {
  if (score.type === 'mate') {
    return `${score.value < 0 ? '-' : ''}M${Math.abs(score.value)}`
  }
  const pawns = (score.value / 100).toFixed(decimals)
  return score.value > 0 ? `+${pawns}` : pawns
}

// Turns engine moves into the normal way of writing them, with move numbers:
//   ["g8f6", "f1b5"] becomes "3... Nf6 4. Bb5"
export function formatMoves(fen: string, uciMoves: string[]): string {
  const game = new Chess(fen)

  return uciMoves
    .map((uciMove, index) => {
      const isWhiteMove = game.turn() === 'w'
      const moveNumber = game.moveNumber()
      const move = game.move({
        from: uciMove.slice(0, 2),
        to: uciMove.slice(2, 4),
        promotion: uciMove[4],
      })

      if (isWhiteMove) return `${moveNumber}. ${move.san}`
      return index === 0 ? `${moveNumber}... ${move.san}` : move.san
    })
    .join(' ')
}
