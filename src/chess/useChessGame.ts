import { useMemo, useState } from 'react'
import { Chess, DEFAULT_POSITION, type Move } from 'chess.js'
import { parseGameText, type GameRecord } from './gameText.ts'
import { toPlayedMove, type PlayedMove } from './playedMove.ts'

export type GameResult = '1-0' | '0-1' | '½-½'

const NEW_GAME: GameRecord = { startFen: DEFAULT_POSITION, moves: [], headers: {} }

// Keeps the list of moves as the state, and replays them to get the position.
// A Chess object changes in place, so React wouldn't notice if it was the state.
export function useChessGame() {
  const [record, setRecord] = useState<GameRecord>(NEW_GAME)
  // How many of the moves are on the board. Going back lowers this number and
  // keeps the later moves, so you can go forward again.
  const [moveIndex, setMoveIndex] = useState(0)

  const { startFen, moves } = record
  const fullGame = useMemo(() => replayMoves(startFen, moves), [startFen, moves])
  const game = useMemo(
    () => replayMoves(startFen, moves.slice(0, moveIndex)),
    [startFen, moves, moveIndex],
  )
  const allMoves = fullGame.history({ verbose: true })
  const result = getResult(game)

  // chess.js still returns moves after some draws, so check for the end first.
  const legalMoves: Move[] = result ? [] : game.moves({ verbose: true })

  function playMove(move: PlayedMove) {
    const nextMove = moves[moveIndex]
    // Playing the move that's already next is the same as going forward.
    if (!nextMove || !isSameMove(move, nextMove)) {
      // The old headers (players, result) don't fit once the game is different.
      setRecord({ startFen, moves: [...moves.slice(0, moveIndex), move], headers: {} })
    }
    setMoveIndex(moveIndex + 1)
  }

  function goToMove(index: number) {
    setMoveIndex(Math.max(0, Math.min(index, moves.length)))
  }

  function loadGame(newRecord: GameRecord) {
    setRecord(newRecord)
    setMoveIndex(newRecord.moves.length)
  }

  return {
    fen: game.fen(),
    // Every position from the start of the game to the one on the board.
    fensSoFar: [startFen, ...allMoves.slice(0, moveIndex).map((move) => move.after)],
    allMoves,
    moveIndex,
    legalMoves,
    lastMove: moves[moveIndex - 1],
    checkedKingSquare: game.inCheck()
      ? game.findPiece({ type: 'k', color: game.turn() })[0]
      : undefined,
    result,
    statusText: getStatusText(game),
    playMove,
    // Plays a move by its name, like "Nf3". Leave out the + or # at the end.
    playMoveByName: (name: string) => {
      const move = legalMoves.find(({ san }) => san.replace(/[+#]$/, '') === name)
      if (move) playMove(toPlayedMove(move))
    },
    goToMove,
    startNewGame: () => loadGame(NEW_GAME),
    // Throws an error with a readable message if the text isn't a PGN or FEN.
    loadText: (text: string) => loadGame(parseGameText(text)),
    getPgn: () => createPgn(record),
  }
}

function replayMoves(startFen: string, moves: PlayedMove[]): Chess {
  const game = new Chess(startFen)
  moves.forEach((move) => game.move(move))
  return game
}

function isSameMove(first: PlayedMove, second: PlayedMove): boolean {
  return (
    first.from === second.from &&
    first.to === second.to &&
    first.promotion === second.promotion
  )
}

function createPgn({ startFen, moves, headers }: GameRecord): string {
  const game = replayMoves(startFen, moves)
  Object.entries(headers).forEach(([name, value]) => game.setHeader(name, value))
  return game.pgn()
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
