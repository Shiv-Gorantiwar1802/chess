import { Chess, type Move, type Square } from 'chess.js'
import type { Score } from '../engine/uci.ts'
import { findCaptures, getCaptureGain, PIECE_NAMES, PIECE_VALUES, switchTurn } from './captures.ts'

// Winning less than this, like a bishop for a knight, isn't worth pointing out.
const MIN_PIECE_GAIN = 2

// Finds what a move does and describes it, to finish a sentence that starts with
// the move, like "Nc7+ attacks the king and the rook on a8 at the same time".
// Returns undefined when it doesn't recognize anything. It only says things it
// has checked on the board.
export function describeThreat(
  move: Move,
  scoreAfter?: Score,
  previousMove?: Move,
): string | undefined {
  const game = new Chess(move.after)
  if (game.isCheckmate()) return 'is checkmate'

  if (scoreAfter?.type === 'mate' && isGoodFor(scoreAfter, move)) {
    return `forces checkmate in ${Math.abs(scoreAfter.value)}`
  }
  return describeCapture(move, previousMove) ?? describeAttack(move)
}

// The same, but for a move that was played or could have been. It also notices
// quieter reasons, like getting a piece out of danger.
export function describePurpose(
  move: Move,
  scoreAfter?: Score,
  previousMove?: Move,
): string | undefined {
  return (
    describeThreat(move, scoreAfter, previousMove) ??
    describeRescue(move) ??
    describeDevelopment(move)
  )
}

function isGoodFor(score: Score, move: Move): boolean {
  return move.color === 'w' ? score.value > 0 : score.value < 0
}

function describeCapture(move: Move, previousMove?: Move): string | undefined {
  if (!move.captured) return undefined

  // If the last move took something on the same square, this is only taking
  // back. So what was lost there has to come off.
  const isTakingBack = previousMove?.captured && previousMove.to === move.to
  const alreadyLost = isTakingBack ? PIECE_VALUES[previousMove.captured!] : 0
  const gain = getCaptureGain(new Chess(move.before), move) - alreadyLost
  const pieceName = PIECE_NAMES[move.captured]

  if (gain >= MIN_PIECE_GAIN) {
    const isWholePiece = gain >= PIECE_VALUES[move.captured] - alreadyLost
    return isWholePiece
      ? `wins the ${pieceName} on ${move.to}`
      : `wins material by taking the ${pieceName} on ${move.to}`
  }
  if (isTakingBack) return `takes back on ${move.to}`
  if (gain === 1 && move.captured === 'p') return `wins the pawn on ${move.to}`
  return undefined
}

// One piece that would be lost next, or a fork if there are more.
function describeAttack(move: Move): string | undefined {
  // It doesn't work if the piece can just be taken.
  const canBeTaken = findCaptures(move.after).some(
    (capture) => capture.move.to === move.to && capture.gain > 0,
  )
  if (canBeTaken) return undefined

  const game = new Chess(move.after)
  const targets = findCaptures(switchTurn(move.after))
    .filter((capture) => capture.move.from === move.to && capture.gain >= MIN_PIECE_GAIN)
    .map((capture) => `the ${PIECE_NAMES[capture.move.captured!]} on ${capture.move.to}`)

  const kingSquare = game.findPiece({ type: 'k', color: game.turn() })[0]
  const attacksKing = game.attackers(kingSquare, move.color).includes(move.to)
  if (attacksKing) targets.unshift('the king')

  if (targets.length === 0) return undefined
  if (targets.length === 1) return attacksKing ? undefined : `attacks ${targets[0]}`
  return `attacks ${joinWithAnd(targets)} at the same time`
}

function describeRescue(move: Move): string | undefined {
  // Getting out of check comes first, so nothing else was really in danger yet.
  if (new Chess(move.before).inCheck()) return undefined

  const [danger] = findCaptures(switchTurn(move.before))
  if (!danger || danger.gain < MIN_PIECE_GAIN) return undefined

  const [dangerAfter] = findCaptures(move.after)
  if (dangerAfter && dangerAfter.gain >= MIN_PIECE_GAIN) return undefined

  const pieceName = PIECE_NAMES[danger.move.captured!]
  const square: Square = danger.move.to
  return `saves the ${pieceName} on ${square}, which was in danger`
}

function describeDevelopment(move: Move): string | undefined {
  if (move.isKingsideCastle() || move.isQueensideCastle()) return 'gets the king castled'

  const isMinorPiece = move.piece === 'n' || move.piece === 'b'
  const backRank = move.color === 'w' ? '1' : '8'
  const isEarly = Number(move.before.split(' ')[5]) <= 12
  if (isMinorPiece && isEarly && move.from.endsWith(backRank)) {
    return `develops the ${PIECE_NAMES[move.piece]}`
  }
  return undefined
}

function joinWithAnd(items: string[]): string {
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
