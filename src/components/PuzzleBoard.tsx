import { Chess } from 'chess.js'
import type { PlayedMove } from '../chess/moveTree.ts'
import { parsePiecePlacement } from '../chess/position.ts'
import type { Attempt } from '../puzzles/usePuzzles.ts'
import { Chessboard } from './Chessboard.tsx'
import { PlayerStrip } from './PlayerStrip.tsx'

type PuzzleBoardProps = {
  attempt: Attempt
  onMove: (move: PlayedMove, san: string) => void
}

// The board while you solve a puzzle. It's separate from the game on the normal
// board, so that one is still there when you go back. There's no evaluation bar,
// because it would give the answer away.
export function PuzzleBoard({ attempt, onMove }: PuzzleBoardProps) {
  const { puzzle, status } = attempt
  const isSolving = status === 'solving'
  const isFlipped = puzzle.playerColor === 'b'

  const game = new Chess(puzzle.fen)
  if (!isSolving) game.move(puzzle.solution)
  const legalMoves = isSolving ? game.moves({ verbose: true }) : []

  const headers = isFlipped
    ? { White: puzzle.opponent, Black: puzzle.player }
    : { White: puzzle.player, Black: puzzle.opponent }

  function handleMove({ from, to, promotion }: PlayedMove) {
    const move = legalMoves.find(
      (legalMove) =>
        legalMove.from === from && legalMove.to === to && legalMove.promotion === promotion,
    )
    if (move) onMove({ from, to, promotion }, move.san)
  }

  return (
    <>
      <PlayerStrip className="top-player" color={isFlipped ? 'w' : 'b'} headers={headers} />
      <Chessboard
        position={parsePiecePlacement(game.fen())}
        legalMoves={legalMoves}
        lastMove={isSolving ? puzzle.previousMove : puzzle.solution}
        lastMoveGrade={isSolving ? undefined : 'best'}
        checkedKingSquare={
          game.inCheck() ? game.findPiece({ type: 'k', color: game.turn() })[0] : undefined
        }
        isFlipped={isFlipped}
        onMove={handleMove}
      />
      <PlayerStrip
        className="bottom-player"
        color={puzzle.playerColor}
        headers={headers}
        status={isSolving ? 'Your move' : undefined}
      />
    </>
  )
}
