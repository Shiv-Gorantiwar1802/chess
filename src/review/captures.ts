import { Chess, type Move, type PieceSymbol } from 'chess.js'

export const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

// How much material a capture wins once both sides are done taking on that
// square. Taking a defended pawn with a queen gives 1 - 9 = -8.
export function getCaptureGain(game: Chess, capture: Move): number {
  const capturedValue = capture.captured ? PIECE_VALUES[capture.captured] : 0

  game.move(capture)
  // Making the full list of moves is slow, so only the pieces that attack the
  // square get checked.
  const recaptures = game
    .attackers(capture.to, game.turn())
    .flatMap((square) => game.moves({ square, verbose: true }))
    .filter((move) => move.to === capture.to)
    // The cheapest piece takes back first.
    .sort((a, b) => PIECE_VALUES[a.piece] - PIECE_VALUES[b.piece])
  // Nobody has to take back, so it never counts as less than 0.
  const recaptureGain = recaptures[0] ? Math.max(0, getCaptureGain(game, recaptures[0])) : 0
  game.undo()

  return capturedValue - recaptureGain
}

export type RatedCapture = { move: Move; gain: number }

// The explanations ask about the same few positions many times, so this keeps the
// answers for the latest ones.
const captureCache = new Map<string, RatedCapture[]>()
const MAX_CACHE_SIZE = 500

// Every capture for the side to move, with the one that wins the most first.
export function findCaptures(fen: string): RatedCapture[] {
  const cachedCaptures = captureCache.get(fen)
  if (cachedCaptures) return cachedCaptures

  const game = new Chess(fen)
  const captures = game
    .moves({ verbose: true })
    // After switchTurn the king can look like it can be taken.
    .filter((move) => move.captured && move.captured !== 'k')
    .map((move) => ({ move, gain: getCaptureGain(game, move) }))
    .sort((a, b) => b.gain - a.gain)

  if (captureCache.size >= MAX_CACHE_SIZE) captureCache.clear()
  captureCache.set(fen, captures)
  return captures
}

// The same position, but with the other side to move. It answers "what could
// they do if it was their turn?"
export function switchTurn(fen: string): string {
  const [pieces, turn, castling] = fen.split(' ')
  return `${pieces} ${turn === 'w' ? 'b' : 'w'} ${castling} - 0 1`
}
