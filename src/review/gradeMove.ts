import type { Move } from 'chess.js'
import { findCaptures, PIECE_VALUES, switchTurn } from './captures.ts'
import type { Grade } from './grades.ts'

// The most winning chance a move can lose and still get the grade. These are the
// cutoffs chess.com publishes for its own grades:
// https://support.chess.com/en/articles/8572705
const MAX_LOSS = { excellent: 0.02, good: 0.05, inaccuracy: 0.1, mistake: 0.2 }

// chess.com describes the other grades in words only, so these are my numbers.
const MIN_GAP_FOR_GREAT = 0.2
const MIN_SACRIFICE = 2
const CLEARLY_WINNING = 0.9

export type MoveFacts = {
  move: Move
  previousMove?: Move
  isBook: boolean
  isBestMove: boolean
  legalMoveCount: number
  // Winning chances from 0 to 1, always for the player who made the move.
  chanceBefore: number
  chanceAfter: number
  // What the chance would be after the second best move, if there is one.
  secondBestChance?: number
  // How much chance the opponent gave away with the move before this one.
  opponentLoss: number
}

export function getLoss({ isBestMove, chanceBefore, chanceAfter }: MoveFacts): number {
  // The engine can score the same move a bit differently one position later, so
  // the best move always counts as losing nothing.
  return isBestMove ? 0 : Math.max(0, chanceBefore - chanceAfter)
}

export function gradeMove(facts: MoveFacts): Grade {
  const loss = getLoss(facts)
  if (facts.isBook && loss <= MAX_LOSS.inaccuracy) return 'book'
  if (isBrilliant(facts, loss)) return 'brilliant'
  if (isGreat(facts)) return 'great'
  if (facts.isBestMove) return 'best'
  if (loss <= MAX_LOSS.excellent) return 'excellent'
  if (isTricky(facts, loss)) return 'tricky'
  if (loss <= MAX_LOSS.good) return 'good'
  if (loss <= MAX_LOSS.inaccuracy) return 'inaccuracy'
  if (isMiss(facts, loss)) return 'miss'
  return loss <= MAX_LOSS.mistake ? 'mistake' : 'blunder'
}

// A sacrifice that works, when the game wasn't already won without it.
function isBrilliant(facts: MoveFacts, loss: number): boolean {
  const otherChance = facts.secondBestChance ?? 1
  return (
    loss <= MAX_LOSS.excellent &&
    facts.chanceAfter >= 0.5 &&
    otherChance < CLEARLY_WINNING &&
    getSacrificedMaterial(facts.move) >= MIN_SACRIFICE
  )
}

// The only move that holds the position together. Taking a piece back is too
// obvious to count.
function isGreat(facts: MoveFacts): boolean {
  const { move, previousMove, isBestMove, legalMoveCount, chanceAfter, secondBestChance } = facts
  const isTakingBack = previousMove?.captured && previousMove.to === move.to
  return (
    isBestMove &&
    legalMoveCount > 1 &&
    !isTakingBack &&
    secondBestChance !== undefined &&
    chanceAfter >= 0.4 &&
    chanceAfter - secondBestChance >= MIN_GAP_FOR_GREAT
  )
}

// A sacrifice that isn't quite right, but is hard to answer.
function isTricky(facts: MoveFacts, loss: number): boolean {
  return (
    loss <= MAX_LOSS.inaccuracy &&
    facts.chanceAfter >= 0.4 &&
    facts.chanceAfter < CLEARLY_WINNING &&
    getSacrificedMaterial(facts.move) >= MIN_SACRIFICE
  )
}

// The opponent slipped, and this move gave all of it back. If it also made
// things worse than they were before that, it's a mistake or a blunder.
function isMiss({ opponentLoss, chanceBefore, chanceAfter }: MoveFacts, loss: number): boolean {
  const chanceBeforeSlip = chanceBefore - opponentLoss
  return (
    opponentLoss >= MAX_LOSS.inaccuracy &&
    loss >= MAX_LOSS.inaccuracy &&
    chanceAfter >= chanceBeforeSlip - MAX_LOSS.good
  )
}

// How much the opponent can win by taking something, minus what this move took.
export function getSacrificedMaterial(move: Move): number {
  const [bestCapture] = findCaptures(move.after)
  if (!bestCapture || bestCapture.move.captured === 'p') return 0

  // It's not a sacrifice if that piece was already about to be lost.
  const sacrificedSquare = bestCapture.move.to
  const wasAlreadyHanging =
    sacrificedSquare !== move.to &&
    findCaptures(switchTurn(move.before)).some(
      (capture) => capture.move.to === sacrificedSquare && capture.gain >= MIN_SACRIFICE,
    )
  if (wasAlreadyHanging) return 0

  const takenValue = move.captured ? PIECE_VALUES[move.captured] : 0
  return bestCapture.gain - takenValue
}
