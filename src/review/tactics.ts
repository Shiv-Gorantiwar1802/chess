import { Chess, type Move, type Square } from 'chess.js'
import type { Score } from '../engine/uci.ts'
import {
  findCaptures,
  getCaptureGain,
  PIECE_NAMES,
  PIECE_VALUES,
  switchTurn,
  type RatedCapture,
} from './captures.ts'
import { getPiecesOnLines, isBetween, type PlacedPiece } from './lines.ts'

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
  return (
    describeCapture(move, previousMove) ??
    describeDiscoveredAttack(move) ??
    describeAttack(move)
  )
}

// The same, but for a move that was played or could have been. It also notices
// when the move gets a piece out of danger.
export function describePurpose(
  move: Move,
  scoreAfter?: Score,
  previousMove?: Move,
): string | undefined {
  return describeThreat(move, scoreAfter, previousMove) ?? describeRescue(move)
}

// Things that are good to do but don't win anything by themselves. So these are
// only worth saying when there's no better reason.
export function describeQuietIdea(move: Move): string | undefined {
  return describePin(move) ?? describeDevelopment(move)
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

// When a piece moves out of the way of a rook, bishop or queen behind it, and
// that one now attacks something.
function describeDiscoveredAttack(move: Move): string | undefined {
  const game = new Chess(move.after)
  const kingSquare = getOpponentKing(game).square
  const checkingSquares = game.attackers(kingSquare, move.color)

  const [target] = findThreatenedPieces(move).filter(
    ({ move: capture }) =>
      capture.from !== move.to && isBetween(move.from, capture.from, capture.to),
  )
  const attacker = checkingSquares.find((square) => square !== move.to)

  if (attacker) {
    const checker = `the ${nameAt(game, attacker)}`
    const [otherTarget] = findThreatenedPieces(move).filter(
      ({ move: capture }) => capture.from === move.to,
    )
    return otherTarget
      ? `opens up a check from ${checker} and attacks ${nameTarget(otherTarget)} at the same time`
      : `opens up a check from ${checker}`
  }
  if (!target || canBeTaken(move.after, target.move.from)) return undefined
  return `opens up an attack from the ${nameAt(game, target.move.from)} on ${nameTarget(target)}`
}

function describeAttack(move: Move): string | undefined {
  // It doesn't work if the piece can just be taken.
  if (canBeTaken(move.after, move.to)) return undefined

  const game = new Chess(move.after)
  const targets = findThreatenedPieces(move)
    .filter((capture) => capture.move.from === move.to)
    .map(nameTarget)

  const attacksKing = game.attackers(getOpponentKing(game).square, move.color).includes(move.to)
  if (attacksKing) targets.unshift('the king')
  if (targets.length === 0) return undefined
  if (targets.length > 1) return `attacks ${joinWithAnd(targets)} at the same time`

  const skewer = describeSkewer(move)
  if (skewer) return skewer
  if (attacksKing) return undefined
  const isPinnedToKing = describePin(move)?.endsWith('to the king')
  return `attacks ${targets[0]}${isPinnedToKing ? ', which is pinned to the king' : ''}`
}

// When a piece gets out of an attack, and the one behind it gets lost.
function describeSkewer(move: Move): string | undefined {
  for (const [front, back] of findLinedUpPieces(move)) {
    const isFrontWorthMore = PIECE_VALUES[front.type] > PIECE_VALUES[back.type]
    if (isFrontWorthMore && isOneAlwaysLost(move, front, back)) {
      return `attacks ${nameKingOrPiece(front)}, and the ${namePlaced(back)} is behind it (a skewer)`
    }
  }
  return undefined
}

// Tries every reply, and checks that one of the two pieces can still be won.
function isOneAlwaysLost(move: Move, front: PlacedPiece, back: PlacedPiece): boolean {
  const replies = new Chess(move.after).moves({ verbose: true })
  return replies.every((reply) =>
    findCaptures(reply.after).some(({ move: capture, gain }) => {
      // The front piece can also take the attacker and get taken back.
      if (capture.to === move.to) return gain - PIECE_VALUES[move.piece] >= MIN_PIECE_GAIN
      const takesOne = capture.to === front.square || capture.to === back.square
      return capture.from === move.to && takesOne && gain >= MIN_PIECE_GAIN
    }),
  )
}

// When a piece can't move, because something worth more is behind it.
export function describePin(move: Move): string | undefined {
  if (canBeTaken(move.after, move.to)) return undefined

  for (const [front, back] of findLinedUpPieces(move)) {
    const isBackWorthMore = PIECE_VALUES[back.type] > PIECE_VALUES[front.type]
    if (front.type === 'p' || !isBackWorthMore) continue
    if (back.type === 'k' || isLostWithout(move, front, back)) {
      return `pins the ${namePlaced(front)} to ${nameKingOrPiece(back)}`
    }
  }
  return undefined
}

// Pairs of enemy pieces where one is right behind the other, seen from the piece
// that just moved.
function findLinedUpPieces(move: Move): [PlacedPiece, PlacedPiece][] {
  return getPiecesOnLines(new Chess(move.after), move.to).flatMap(([front, back]) => {
    const areBothEnemies = front && back && front.color !== move.color && back.color !== move.color
    return areBothEnemies ? [[front, back] as [PlacedPiece, PlacedPiece]] : []
  })
}

// If the back piece could be won once the front one is gone.
function isLostWithout(move: Move, front: PlacedPiece, back: PlacedPiece): boolean {
  const game = new Chess(switchTurn(move.after))
  game.remove(front.square)
  return findCaptures(game.fen()).some(
    ({ move: capture, gain }) =>
      capture.from === move.to && capture.to === back.square && gain >= MIN_PIECE_GAIN,
  )
}

// The pieces that the player could win if they got to move again.
function findThreatenedPieces(move: Move): RatedCapture[] {
  return findCaptures(switchTurn(move.after)).filter(({ gain }) => gain >= MIN_PIECE_GAIN)
}

function canBeTaken(fen: string, square: Square): boolean {
  return findCaptures(fen).some((capture) => capture.move.to === square && capture.gain > 0)
}

// It's the opponent's turn after a move, so their king is the one to move.
function getOpponentKing(game: Chess): PlacedPiece {
  const square = game.findPiece({ type: 'k', color: game.turn() })[0]
  return { type: 'k', color: game.turn(), square }
}

function nameTarget({ move }: RatedCapture): string {
  return `the ${PIECE_NAMES[move.captured!]} on ${move.to}`
}

function namePlaced({ type, square }: PlacedPiece): string {
  return `${PIECE_NAMES[type]} on ${square}`
}

function nameAt(game: Chess, square: Square): string {
  return namePlaced({ ...game.get(square)!, square })
}

function nameKingOrPiece(piece: PlacedPiece): string {
  return piece.type === 'k' ? 'the king' : `the ${namePlaced(piece)}`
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
