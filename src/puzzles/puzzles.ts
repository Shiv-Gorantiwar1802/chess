import { Chess, type Color } from 'chess.js'
import type { PlayedMove } from '../chess/moveTree.ts'
import type { ChesscomGame } from '../chesscom/chesscomGames.ts'
import type { Grade } from '../review/grades.ts'
import type { ReviewedMove } from '../review/reviewGame.ts'

// Inaccuracies are left out, because they're often a matter of taste.
const PUZZLE_GRADES: Grade[] = ['mistake', 'miss', 'blunder']

// How much better than every other move the answer has to be, as a share of
// winning chance. Without this, a good move could get marked as wrong.
const MIN_LEAD = 0.15

// A position from one of your games where you missed the right move. It only has
// plain values, so it can be saved as JSON.
export type Puzzle = {
  id: string
  // The position you have to find the move in.
  fen: string
  playerColor: Color
  // What the opponent did right before it.
  previousMove?: PlayedMove
  solution: PlayedMove & { san: string }
  // What you did in the game, and why it was wrong.
  playedSan: string
  playedGrade: Grade
  explanation: string
  player: string
  opponent: string
  gameUrl: string
  // Times are in milliseconds, like Date.now() gives.
  gameTime: number
  // When to show it again. It's 0 for new puzzles, so they're ready right away.
  dueTime: number
  // How many times in a row you got it on the first try.
  streak: number
}

// Picks the moves of a reviewed game that make a good puzzle.
export function createPuzzles(game: ChesscomGame, moves: ReviewedMove[]): Puzzle[] {
  const playerColor = game.playerColor === 'white' ? 'w' : 'b'

  return moves
    .filter((reviewed) => reviewed.move.color === playerColor && isGoodPuzzle(reviewed))
    .map(({ nodeId, move, grade, explanation, bestMove }) => {
      const previousMove = moves.find((reviewed) => reviewed.move.after === move.before)?.move
      return {
        id: `${game.url}#${nodeId}`,
        fen: move.before,
        playerColor,
        previousMove: previousMove && { from: previousMove.from, to: previousMove.to },
        solution: {
          from: bestMove.from,
          to: bestMove.to,
          promotion: bestMove.promotion,
          san: bestMove.san,
        },
        playedSan: move.san,
        playedGrade: grade,
        explanation,
        player: game.player.username,
        opponent: game.opponent.username,
        gameUrl: game.url,
        gameTime: game.endDate.getTime(),
        dueTime: 0,
        streak: 0,
      }
    })
}

export function isGoodPuzzle({ grade, bestMoveLead }: ReviewedMove): boolean {
  return PUZZLE_GRADES.includes(grade) && bestMoveLead >= MIN_LEAD
}

export function isCorrectMove({ fen, solution }: Puzzle, move: PlayedMove): boolean {
  const isSolution =
    move.from === solution.from &&
    move.to === solution.to &&
    move.promotion === solution.promotion
  // Any checkmate is right, even if the engine picked a different one.
  return isSolution || new Chess(fen).move(move).san.endsWith('#')
}
