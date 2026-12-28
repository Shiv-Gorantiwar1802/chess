import { useEffect, useRef } from 'react'
import type { Move } from 'chess.js'
import './MoveList.css'

type MoveListProps = {
  moves: Move[]
  // How many of the moves are on the board right now.
  moveIndex: number
  onSelect: (moveIndex: number) => void
}

export function MoveList({ moves, moveIndex, onSelect }: MoveListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  // Keeps the current move in view. scrollIntoView would also move the whole
  // page on a phone, so this only scrolls the list.
  useEffect(() => {
    const list = listRef.current
    const currentMove = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list) return
    list.scrollTop = currentMove
      ? currentMove.offsetTop - list.clientHeight / 2
      : 0
  }, [moveIndex, moves.length])

  return (
    <div ref={listRef} className="move-list" aria-label="Moves" role="group">
      {moves.length === 0 && <p>Moves will show up here.</p>}
      {moves.map((move, index) => {
        // A FEN has the move number as its last part.
        const moveNumber = move.before.split(' ')[5]
        const isWhiteMove = move.color === 'w'

        return (
          <span key={index}>
            {isWhiteMove && `${moveNumber}. `}
            {!isWhiteMove && index === 0 && `${moveNumber}... `}
            <button
              type="button"
              aria-current={index + 1 === moveIndex ? 'step' : undefined}
              onClick={() => onSelect(index + 1)}
            >
              {move.san}
            </button>
          </span>
        )
      })}
    </div>
  )
}
