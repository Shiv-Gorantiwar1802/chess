import { useEffect, useRef } from 'react'
import { getMoveTextParts } from '../chess/moveText.ts'
import { START_ID, type MoveTree } from '../chess/moveTree.ts'
import './MoveList.css'

type MoveListProps = {
  tree: MoveTree
  // The move that's on the board right now.
  currentId: number
  isInSideVariation: boolean
  onSelect: (nodeId: number) => void
  onPromote: () => void
  onDelete: () => void
}

export function MoveList({
  tree,
  currentId,
  isInSideVariation,
  onSelect,
  onPromote,
  onDelete,
}: MoveListProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const parts = getMoveTextParts(tree)

  // Keeps the current move in view. scrollIntoView would also move the whole
  // page on a phone, so this only scrolls the list.
  useEffect(() => {
    const list = listRef.current
    const currentMove = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list) return
    list.scrollTop = currentMove
      ? currentMove.offsetTop - list.clientHeight / 2
      : 0
  }, [currentId, tree])

  return (
    <div className="move-panel">
      <div ref={listRef} className="move-list" aria-label="Moves" role="group">
        {parts.length === 0 && <p>Moves will show up here.</p>}
        {parts.map((part, index) => {
          const className = part.depth > 0 ? 'variation' : undefined

          if (part.type !== 'move') {
            return (
              <span key={index} className={className}>
                {part.type === 'open' ? '(' : ') '}
              </span>
            )
          }
          return (
            <span key={index} className={className}>
              {part.numberText && `${part.numberText} `}
              <button
                type="button"
                aria-current={part.nodeId === currentId ? 'step' : undefined}
                onClick={() => onSelect(part.nodeId)}
              >
                {part.san}
              </button>{' '}
            </span>
          )
        })}
      </div>

      <div className="move-actions">
        <button type="button" onClick={onPromote} disabled={!isInSideVariation}>
          Make main line
        </button>
        <button type="button" onClick={onDelete} disabled={currentId === START_ID}>
          Delete from here
        </button>
      </div>
    </div>
  )
}
