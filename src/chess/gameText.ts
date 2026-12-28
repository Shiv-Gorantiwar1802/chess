import { Chess, DEFAULT_POSITION, type Color } from 'chess.js'
import type { PlayedMove } from './useChessGame.ts'

export type GameRecord = {
  startFen: string
  moves: PlayedMove[]
  // The info at the top of a PGN, like the player names and the date.
  headers: Record<string, string>
}

// Reads a FEN (one position) or a PGN (a whole game) and figures out which one
// it is. A FEN always starts with 8 ranks separated by slashes.
export function parseGameText(text: string): GameRecord {
  const trimmedText = text.trim()
  if (!trimmedText) throw new Error('Paste a PGN or FEN first.')

  const isFen = /^([1-8pnbrqk]+\/){7}[1-8pnbrqk]+(\s|$)/i.test(trimmedText)
  return isFen ? parseFen(trimmedText) : parsePgn(trimmedText)
}

function parseFen(text: string): GameRecord {
  // People often copy just the first parts, so fill in the rest.
  const defaultFields = ['', 'w', '-', '-', '0', '1']
  const fields = text.split(/\s+/)
  const fen = defaultFields.map((field, index) => fields[index] ?? field).join(' ')

  let game: Chess
  try {
    game = new Chess(fen)
  } catch {
    throw new Error("That FEN isn't valid.")
  }
  if (!isPossiblePosition(game)) {
    throw new Error("That position can't happen in a real game.")
  }
  return { startFen: game.fen(), moves: [], headers: {} }
}

function parsePgn(text: string): GameRecord {
  const game = new Chess()
  try {
    game.loadPgn(text)
  } catch {
    throw new Error("Couldn't read that as a PGN or FEN.")
  }

  const moves = game.history({ verbose: true })
  const headers = game.getHeaders()
  if (moves.length === 0 && !headers.FEN) {
    throw new Error("Couldn't find any moves in that PGN.")
  }
  return {
    startFen: headers.FEN ?? DEFAULT_POSITION,
    moves: moves.map(({ from, to, promotion }) => ({ from, to, promotion })),
    headers,
  }
}

// chess.js lets some impossible positions through, and those can crash the engine.
function isPossiblePosition(game: Chess): boolean {
  const pieces = game.board().flat()
  const countPieces = (color: Color) =>
    pieces.filter((piece) => piece?.color === color).length

  // If it's your turn, the other king can't already be in check.
  const waitingColor = game.turn() === 'w' ? 'b' : 'w'
  const [waitingKing] = game.findPiece({ type: 'k', color: waitingColor })

  return (
    countPieces('w') <= 16 &&
    countPieces('b') <= 16 &&
    !game.isAttacked(waitingKing, game.turn())
  )
}
