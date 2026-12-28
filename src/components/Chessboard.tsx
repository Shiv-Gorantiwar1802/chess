import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Move, PieceSymbol, Square } from 'chess.js'
import type { BoardPosition } from '../chess/position.ts'
import type { PlayedMove } from '../chess/moveTree.ts'
import { getGradeInfo, type Grade } from '../review/grades.ts'
import { BoardArrows } from './BoardArrows.tsx'
import { GradeIcon } from './GradeIcon.tsx'
import { PieceIcon } from './PieceIcon.tsx'
import { PromotionPicker } from './PromotionPicker.tsx'
import { useBoardMarks, type BoardMark } from './useBoardMarks.ts'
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
  // The last move's grade, if the game has been reviewed.
  lastMoveGrade?: Grade
  // Gets an arrow, to show what would have been better.
  suggestedMove?: PlayedMove
  checkedKingSquare?: Square
  // True when Black is at the bottom.
  isFlipped: boolean
  onMove: (move: PlayedMove) => void
}

export function Chessboard({
  position,
  legalMoves,
  lastMove,
  lastMoveGrade,
  suggestedMove,
  checkedKingSquare,
  isFlipped,
  onMove,
}: ChessboardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<PlayedMove | null>(null)

  const {
    visibleMarks,
    startMark,
    moveMark,
    finishMark,
    cancelMark,
    clearMarks,
  } = useBoardMarks(getSquareAt)

  // In the order they show up on the screen, from the top left.
  const files = isFlipped ? FILES.toReversed() : FILES
  const ranks = isFlipped ? RANKS.toReversed() : RANKS

  const arrows = visibleMarks.filter((mark) => mark.from !== mark.to)
  if (suggestedMove) arrows.unshift(getSuggestedArrow(suggestedMove))

  const canMoveFrom = (square: Square) =>
    legalMoves.some((move) => move.from === square)

  const findLegalMove = (from: Square | null, to: Square) =>
    legalMoves.find((move) => move.from === from && move.to === to)

  function tryMove(from: Square, to: Square) {
    const move = findLegalMove(from, to)
    if (!move) return

    setSelectedSquare(null)
    clearMarks()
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

  function handlePointerDown(event: PointerEvent) {
    if (!event.isPrimary || pendingPromotion) return
    // On a Mac, holding control while clicking counts as a right click.
    if (event.button === 2 || (event.button === 0 && event.ctrlKey)) {
      startMark(event)
      return
    }
    if (event.button !== 0) return
    clearMarks()

    const square = getSquareAt(event)
    if (!square || !canMoveFrom(square)) return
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
    moveMark(event)
    if (!drag || !event.isPrimary) return
    const offsetX = event.clientX - drag.startX
    const offsetY = event.clientY - drag.startY
    if (!drag.hasMoved && Math.hypot(offsetX, offsetY) < DRAG_THRESHOLD) return

    if (!drag.hasMoved) {
      setSelectedSquare(drag.from)
      // Keeps the events coming even if the pointer leaves the board.
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    setDrag({ ...drag, offsetX, offsetY, hasMoved: true })
  }

  function handlePointerUp(event: PointerEvent) {
    finishMark(event)
    if (!drag || !event.isPrimary) return
    if (drag.hasMoved) {
      const square = getSquareAt(event)
      if (square) tryMove(drag.from, square)
    }
    setDrag(null)
  }

  function handlePointerCancel() {
    setDrag(null)
    cancelMark()
  }

  function getSquareAt(event: PointerEvent): Square | null {
    const board = boardRef.current!.getBoundingClientRect()
    const columnIndex = Math.floor(((event.clientX - board.left) / board.width) * 8)
    const rowIndex = Math.floor(((event.clientY - board.top) / board.height) * 8)
    const file = files[columnIndex]
    const rank = ranks[rowIndex]
    return file && rank ? getSquareName(file, rank) : null
  }

  function getSquareCenter(square: Square) {
    return {
      x: files.indexOf(square[0]) + 0.5,
      y: ranks.indexOf(Number(square[1])) + 0.5,
    }
  }

  function handlePromotionPick(promotion: PieceSymbol) {
    if (!pendingPromotion) return
    onMove({ ...pendingPromotion, promotion })
    setPendingPromotion(null)
  }

  // The CSS mixes this color into the squares of the last move.
  const gradeStyle = lastMoveGrade
    ? ({ '--grade-color': getGradeInfo(lastMoveGrade).color } as CSSProperties)
    : undefined

  return (
    <div className="board-frame">
      <div
        ref={boardRef}
        className="chessboard"
        style={gradeStyle}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(event) => event.preventDefault()}
      >
        {ranks.map((rank, rowIndex) =>
          files.map((file, columnIndex) => {
            const square = getSquareName(file, rank)
            // The position always has rank 8 first and the a-file first.
            const piece = position[RANKS.indexOf(rank)][FILES.indexOf(file)]
            const highlight = visibleMarks.find(
              (mark) => mark.from === square && mark.to === square,
            )
            const isLegalTarget = Boolean(findLegalMove(selectedSquare, square))
            const isMovable = canMoveFrom(square)
            const isDragged = drag?.hasMoved && drag.from === square

            // The top left square is light from both sides, and the colors
            // alternate from there.
            const classNames = [
              'square',
              (rowIndex + columnIndex) % 2 === 0 ? 'light' : 'dark',
            ]
            if (square === lastMove?.from || square === lastMove?.to) {
              classNames.push(lastMoveGrade ? 'graded-move' : 'last-move')
            }
            if (square === selectedSquare) classNames.push('selected')
            if (square === checkedKingSquare) classNames.push('in-check')
            if (highlight) classNames.push(`highlight-${highlight.color}`)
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
              >
                {/* Coordinates only go along the left and bottom edges. */}
                {columnIndex === 0 && (
                  <span className="rank-label">{rank}</span>
                )}
                {rowIndex === 7 && (
                  <span className="file-label">{file}</span>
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
                {lastMoveGrade && square === lastMove?.to && (
                  <GradeIcon grade={lastMoveGrade} />
                )}
              </button>
            )
          }),
        )}

        <BoardArrows
          arrows={arrows}
          getSquareCenter={getSquareCenter}
        />

        {pendingPromotion && (
          <PromotionPicker
            color={pendingPromotion.to.endsWith('8') ? 'white' : 'black'}
            columnIndex={files.indexOf(pendingPromotion.to[0])}
            isAtTop={pendingPromotion.to.endsWith(String(ranks[0]))}
            onPick={handlePromotionPick}
            onCancel={() => setPendingPromotion(null)}
          />
        )}
      </div>
    </div>
  )
}

function getSuggestedArrow({ from, to }: PlayedMove): BoardMark {
  return { from, to, color: 'green' }
}

function getSquareName(file: string, rank: number): Square {
  return `${file}${rank}` as Square
}

function getSquareLabel(
  square: Square,
  piece: BoardPosition[number][number],
  isLegalTarget: boolean,
): string {
  const pieceName = piece ? `${piece.color} ${piece.type}` : 'empty'
  return `${square}, ${pieceName}${isLegalTarget ? ', legal move' : ''}`
}
