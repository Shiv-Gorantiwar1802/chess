export const OPENINGS_FILE_COUNT = 512

// The parts of a FEN that make a position different: the pieces, whose turn it
// is, castling and en passant. The move counters at the end don't matter.
export function getPositionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

// Which file a position is saved in. It's a simple hash, so the site can work
// it out without needing a list of every position.
export function getOpeningsFileIndex(positionKey: string): number {
  let hash = 0
  for (const character of positionKey) {
    hash = (hash * 31 + character.charCodeAt(0)) % 1_000_003
  }
  return hash % OPENINGS_FILE_COUNT
}
