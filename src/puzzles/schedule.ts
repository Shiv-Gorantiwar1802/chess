import type { Puzzle } from './puzzles.ts'

const DAY = 24 * 60 * 60 * 1000

// How many days until a puzzle comes back. The more often you solve it in a
// row, the longer it stays away. This is called spaced repetition.
const DAYS_BY_STREAK = [1, 3, 7, 21, 60]

// The puzzle that has been waiting the longest. Undefined if none are due yet.
export function getNextPuzzle(puzzles: Puzzle[], now: number): Puzzle | undefined {
  return getDuePuzzles(puzzles, now).toSorted((a, b) => a.dueTime - b.dueTime)[0]
}

export function getDuePuzzles(puzzles: Puzzle[], now: number): Puzzle[] {
  return puzzles.filter((puzzle) => puzzle.dueTime <= now)
}

// Only the first try counts. A wrong one starts the streak over.
export function scheduleAgain(puzzle: Puzzle, isSolved: boolean, now: number): Puzzle {
  const streak = isSolved ? puzzle.streak + 1 : 0
  const days = DAYS_BY_STREAK[Math.min(streak, DAYS_BY_STREAK.length - 1)]
  return { ...puzzle, streak, dueTime: now + days * DAY }
}
