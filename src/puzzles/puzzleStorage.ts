import type { Puzzle } from './puzzles.ts'

const STORAGE_KEY = 'puzzles'

export type PuzzleCollection = {
  puzzles: Puzzle[]
  // The games that were already searched, so they don't get searched again.
  checkedGameUrls: string[]
}

// One collection for each chess.com username, in lowercase.
export type PuzzleCollections = Record<string, PuzzleCollection>

// The puzzles only live in this browser. Reading or writing localStorage throws
// an error if the browser blocks it, and then they last until the page closes.
export function readCollections(): PuzzleCollections {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function saveCollections(collections: PuzzleCollections) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collections))
  } catch {
    // Nothing to do.
  }
}
