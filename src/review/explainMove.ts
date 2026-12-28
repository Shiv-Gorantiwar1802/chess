import { Chess, type Move } from 'chess.js'
import { formatMoves, type EngineLine } from '../engine/uci.ts'
import { PIECE_VALUES } from './captures.ts'
import { getSacrificedMaterial } from './gradeMove.ts'
import { isBadGrade, type Grade } from './grades.ts'
import { describePin, describePurpose, describeQuietIdea, describeThreat } from './tactics.ts'

// How many moves of an engine line to look at. Later ones are mostly guesses.
const MAX_LINE_LENGTH = 6
const SHORT_LINE_LENGTH = 4
const MIN_MATERIAL = 2

export type ExplanationInput = {
  move: Move
  previousMove?: Move
  grade: Grade
  openingName?: string
  legalMoveCount: number
  // The best lines before the move, and the best line after it.
  linesBefore: EngineLine[]
  lineAfter?: EngineLine
  // Winning chances from 0 to 1, for the player who made the move.
  chanceBefore: number
  chanceAfter: number
  secondBestChance?: number
}

// Says why a move is good or bad. All of it comes from the engine's lines and
// from checking the board. If there's no clear reason, it shows the line.
export function explainMove(input: ExplanationInput): string {
  const { move, grade, openingName } = input
  if (move.san.endsWith('#')) return 'That ends the game.'
  if (grade === 'book') {
    return openingName ? `A known move in the ${openingName}.` : 'A known opening move.'
  }
  return isBadGrade(grade) || grade === 'tricky'
    ? explainBadMove(input)
    : explainGoodMove(input)
}

function explainGoodMove(input: ExplanationInput): string {
  const { move, previousMove, grade, linesBefore, lineAfter, legalMoveCount } = input
  if (legalMoveCount === 1) return 'It was the only legal move.'

  const purpose =
    describePurpose(move, lineAfter?.score, previousMove) ?? describeQuietIdea(move)
  const reason = purpose && `It ${purpose}.`

  if (grade === 'brilliant') {
    const points = getSacrificedMaterial(move)
    return `It gives up ${points} points of material, and it works: the winning chances are still ${formatChance(input.chanceAfter)}. ${showLine(lineAfter, move.after)}`
  }
  if (grade === 'great') {
    const secondMove = readMove(move.before, linesBefore[1].uciMoves[0])
    return joinSentences(
      reason,
      `Nothing else was close. The next best move, ${secondMove.san}, only has a ${formatChance(input.secondBestChance!)} winning chance instead of ${formatChance(input.chanceAfter)}.`,
    )
  }
  if (grade === 'best') return reason ?? "It's the engine's first choice."

  const bestMove = readMove(move.before, linesBefore[0].uciMoves[0])
  const comparison =
    grade === 'excellent'
      ? `It's about as good as the engine's choice, ${bestMove.san}.`
      : `It's fine, but ${bestMove.san} was a bit better.`
  return joinSentences(reason, comparison)
}

function explainBadMove(input: ExplanationInput): string {
  const { move, previousMove, linesBefore, lineAfter, chanceBefore, chanceAfter } = input
  const bestMove = readMove(move.before, linesBefore[0].uciMoves[0])
  const player = move.color === 'w' ? 'White' : 'Black'
  return joinSentences(
    lineAfter && describeProblem(move, lineAfter),
    `${bestMove.san} was better.`,
    describeBestMove(move.before, linesBefore[0], previousMove),
    `${player}'s winning chances go from ${formatChance(chanceBefore)} to ${formatChance(chanceAfter)}.`,
  )
}

// What the opponent can do because of this move.
function describeProblem(move: Move, lineAfter: EngineLine): string {
  const opponent = move.color === 'w' ? 'Black' : 'White'
  const reply = readMove(move.after, lineAfter.uciMoves[0])

  const threat = describeThreat(reply, lineAfter.score, move)
  if (threat && !threat.startsWith('takes back')) {
    return `${opponent} has ${reply.san}, which ${threat}.`
  }
  const material = countMaterialWon(move.after, lineAfter, move)
  if (material >= MIN_MATERIAL) {
    return `${opponent} wins ${material} points of material: ${formatLine(lineAfter, move.after)}.`
  }
  const pin = describePin(reply)
  if (pin) return `${opponent} has ${reply.san}, which ${pin}.`
  return `${opponent}'s best answer goes ${formatLine(lineAfter, move.after, SHORT_LINE_LENGTH)}.`
}

// Says what the engine's first choice does.
export function describeBestMove(fen: string, bestLine: EngineLine, previousMove?: Move): string {
  const bestMove = readMove(fen, bestLine.uciMoves[0])
  const purpose = describePurpose(bestMove, bestLine.score, previousMove)
  if (purpose) return `It ${purpose}.`

  const material = countMaterialWon(fen, bestLine, previousMove)
  if (material >= MIN_MATERIAL) {
    return `It wins ${material} points of material: ${formatLine(bestLine, fen)}.`
  }
  const idea = describeQuietIdea(bestMove)
  if (idea) return `It ${idea}.`
  return `The engine's line goes ${formatLine(bestLine, fen, SHORT_LINE_LENGTH)}.`
}

// Plays out the engine's line and counts how much the side to move wins, minus
// what the move before it just took.
function countMaterialWon(fen: string, line: EngineLine, previousMove?: Move): number {
  const game = new Chess(fen)
  const player = game.turn()
  let won = previousMove?.captured ? -PIECE_VALUES[previousMove.captured] : 0
  let wonWhenQuiet = 0

  for (const uciMove of line.uciMoves.slice(0, MAX_LINE_LENGTH)) {
    const { captured, promotion, color } = game.move(toPlayedMove(uciMove))
    const change =
      (captured ? PIECE_VALUES[captured] : 0) + (promotion ? PIECE_VALUES[promotion] - 1 : 0)
    won += color === player ? change : -change
    // In the middle of a trade the count is off, so only trust it after a move
    // that doesn't take anything.
    if (!captured) wonWhenQuiet = won
  }
  return wonWhenQuiet
}

function showLine(line: EngineLine | undefined, fen: string): string | undefined {
  return line && `The engine's idea is ${formatLine(line, fen)}.`
}

function formatLine(line: EngineLine, fen: string, length = MAX_LINE_LENGTH): string {
  return formatMoves(fen, line.uciMoves.slice(0, length))
}

export function readMove(fen: string, uciMove: string): Move {
  return new Chess(fen).move(toPlayedMove(uciMove))
}

function toPlayedMove(uciMove: string) {
  return { from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] }
}

// 100% and 0% would sound like it's already over, so it stops just before.
function formatChance(chance: number): string {
  return `${Math.min(99, Math.max(1, Math.round(chance * 100)))}%`
}

function joinSentences(...sentences: (string | undefined)[]): string {
  return sentences.filter(Boolean).join(' ')
}
