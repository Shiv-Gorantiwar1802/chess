import { useRef, useState, type PointerEvent } from 'react'
import type { Move, PieceSymbol, Square } from 'chess.js'
import type { BoardPosition } from '../chess/position.ts'
import type { PlayedMove } from '../chess/useChessGame.ts'
import { PieceIcon } from './PieceIcon.tsx'
import { PromotionPicker } from './PromotionPicker.tsx'
import './Chessboard.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1]

// How many pixels the pointer has to move before a click turns into a drag.
const DRAG_THRESHOLD = 5

type Drag = {
  from: Square
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  // Stays false until the pointer passes DRAG_THRESHOLD.
  hasMoved: boolean
}

type ChessboardProps = {
  position: BoardPosition
  legalMoves: Move[]
  lastMove?: PlayedMove
  checkedKingSquare?: Square
  onMove: (move: PlayedMove) => void
}

export function Chessboard({
  position,
  legalMoves,
  lastMove,
  checkedKingSquare,
  onMove,
}: ChessboardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<PlayedMove | null>(null)

  const canMoveFrom = (square: Square) =>
    legalMoves.some((move) => move.from === square)

  const findLegalMove = (from: Square | null, to: Square) =>
    legalMoves.find((move) => move.from === from && move.to === to)

  function tryMove(from: Square, to: Square) {
    const move = findLegalMove(from, to)
    if (!move) return

    setSelectedSquare(null)
    if (move.isPromotion()) {
      // Wait for the player to pick a piece before playing it.
      setPendingPromotion({ from, to })
    } else {
      onMove({ from, to })
    }
  }

  function handleSquareClick(square: Square) {
    if (selectedSquare && findLegalMove(selectedSquare, square)) {
      tryMove(selectedSquare, square)
    } else if (canMoveFrom(square) && square !== selectedSquare) {
      setSelectedSquare(square)
    } else {
      setSelectedSquare(null)
    }
  }

  function handlePointerDown(event: PointerEvent, square: Square) {
    if (event.button !== 0 || !event.isPrimary || !canMoveFrom(square)) return
    setDrag({
      from: square,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: 0,
      offsetY: 0,
      hasMoved: false,
    })
  }

  function handlePointerMove(event: PointerEvent) {
    if (!drag || !event.isPrimary) return
    const offsetX = event.clientX - drag.startX
    const offsetY = event.clientY - drag.startY
    if (!drag.hasMoved && Math.hypot(offsetX, offsetY) < DRAG_THRESHOLD) return

    if (!drag.hasMoved) {
      setSelectedSquare(drag.from)
      // Keeps the events coming even if the pointer leaves the board.
      boardRef.current?.setPointerCapture(event.pointerId)
    }
    setDrag({ ...drag, offsetX, offsetY, hasMoved: true })
  }

  function handlePointerUp(event: PointerEvent) {
    if (!drag || !event.isPrimary) return
    if (drag.hasMoved) {
      const square = getSquareAt(event.clientX, event.clientY)
      if (square) tryMove(drag.from, square)
    }
    setDrag(null)
  }

  function getSquareAt(clientX: number, clientY: number): Square | null {
    const board = boardRef.current!.getBoundingClientRect()
    const columnIndex = Math.floor(((clientX - board.left) / board.width) * 8)
    const rowIndex = Math.floor(((clientY - board.top) / board.height) * 8)
    const isOnBoard =
      columnIndex >= 0 && columnIndex < 8 && rowIndex >= 0 && rowIndex < 8
    return isOnBoard ? getSquareName(rowIndex, columnIndex) : null
  }

  function handlePromotionPick(promotion: PieceSymbol) {
    if (!pendingPromotion) return
    onMove({ ...pendingPromotion, promotion })
    setPendingPromotion(null)
  }

  return (
    <div className="board-frame">
      <div
        ref={boardRef}
        className="chessboard"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {position.map((rankSquares, rowIndex) =>
          rankSquares.map((piece, columnIndex) => {
            const square = getSquareName(rowIndex, columnIndex)
            const isLegalTarget = Boolean(findLegalMove(selectedSquare, square))
            const isMovable = canMoveFrom(square)
            const isDragged = drag?.hasMoved && drag.from === square

            // The top left square (a8) is light, and the colors alternate from there.
            const classNames = [
              'square',
              (rowIndex + columnIndex) % 2 === 0 ? 'light' : 'dark',
            ]
            if (square === lastMove?.from || square === lastMove?.to) {
              classNames.push('last-move')
            }
            if (square === selectedSquare) classNames.push('selected')
            if (square === checkedKingSquare) classNames.push('in-check')
            if (isLegalTarget) classNames.push('legal-target')
            if (isMovable) classNames.push('movable')
            if (piece) classNames.push('occupied')
            if (isDragged) classNames.push('dragged')

            return (
              <button
                key={square}
                type="button"
                className={classNames.join(' ')}
                data-square={square}
                aria-label={getSquareLabel(square, piece, isLegalTarget)}
                aria-pressed={square === selectedSquare}
                // Tab only stops on squares that do something.
                tabIndex={isMovable || isLegalTarget ? 0 : -1}
                onClick={() => handleSquareClick(square)}
                onPointerDown={(event) => handlePointerDown(event, square)}
              >
                {/* Coordinates only go along the left and bottom edges. */}
                {columnIndex === 0 && (
                  <span className="rank-label">{RANKS[rowIndex]}</span>
                )}
                {rowIndex === 7 && (
                  <span className="file-label">{FILES[columnIndex]}</span>
                )}
                {piece && (
                  <span
                    className="piece"
                    style={
                      isDragged
                        ? { transform: `translate(${drag.offsetX}px, ${drag.offsetY}px)` }
                        : undefined
                    }
                  >
                    <PieceIcon piece={piece} />
                  </span>
                )}
              </button>
            )
          }),
        )}

        {pendingPromotion && (
          <PromotionPicker
            color={pendingPromotion.to.endsWith('8') ? 'white' : 'black'}
            columnIndex={FILES.indexOf(pendingPromotion.to[0])}
            onPick={handlePromotionPick}
            onCancel={() => setPendingPromotion(null)}
          />
        )}
      </div>
    </div>
  )
}

function getSquareName(rowIndex: number, columnIndex: number): Square {
  return `${FILES[columnIndex]}${RANKS[rowIndex]}` as Square
}

function getSquareLabel(
  square: Square,
  piece: BoardPosition[number][number],
  isLegalTarget: boolean,
): string {
  const pieceName = piece ? `${piece.color} ${piece.type}` : 'empty'
  return `${square}, ${pieceName}${isLegalTarget ? ', legal move' : ''}`
}
