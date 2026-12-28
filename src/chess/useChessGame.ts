import { useMemo, useState } from 'react'
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'

export type PlayedMove = {
  from: Square
  to: Square
  promotion?: PieceSymbol
}

export type GameResult = '1-0' | '0-1' | '½-½'

// Keeps the list of moves as the only state, and replays them to get the
// current position. A Chess object changes in place, so React wouldn't notice
// if it was the state. It also makes undo as easy as dropping the last move.
export function useChessGame() {
  const [playedMoves, setPlayedMoves] = useState<PlayedMove[]>([])

  const game = useMemo(() => replayMoves(playedMoves), [playedMoves])
  const result = getResult(game)

  // chess.js still returns moves after some draws, so check for the end first.
  const legalMoves: Move[] = result ? [] : game.moves({ verbose: true })

  return {
    fen: game.fen(),
    legalMoves,
    lastMove: playedMoves.at(-1),
    checkedKingSquare: game.inCheck()
      ? game.findPiece({ type: 'k', color: game.turn() })[0]
      : undefined,
    result,
    statusText: getStatusText(game),
    playMove: (move: PlayedMove) => setPlayedMoves([...playedMoves, move]),
    undoMove: () => setPlayedMoves(playedMoves.slice(0, -1)),
    startNewGame: () => setPlayedMoves([]),
    hasMoves: playedMoves.length > 0,
  }
}

function replayMoves(moves: PlayedMove[]): Chess {
  const game = new Chess()
  moves.forEach((move) => game.move(move))
  return game
}

function getResult(game: Chess): GameResult | undefined {
  if (!game.isGameOver()) return undefined
  if (!game.isCheckmate()) return '½-½'
  // The side to move is the one that got checkmated.
  return game.turn() === 'w' ? '0-1' : '1-0'
}

function getStatusText(game: Chess): string {
  const sideToMove = game.turn() === 'w' ? 'White' : 'Black'
  const otherSide = game.turn() === 'w' ? 'Black' : 'White'

  if (game.isCheckmate()) return `Checkmate, ${otherSide} wins`
  if (game.isStalemate()) return 'Draw by stalemate'
  if (game.isThreefoldRepetition()) return 'Draw by repetition'
  if (game.isInsufficientMaterial()) return 'Draw, not enough pieces to checkmate'
  if (game.isDrawByFiftyMoves()) return 'Draw by the 50-move rule'
  if (game.inCheck()) return `${sideToMove} to move, in check`
  return `${sideToMove} to move`
}
