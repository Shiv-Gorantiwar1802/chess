import { useEffect, useRef } from 'react'
import { getMoveTextParts, type MoveTextPart } from '../chess/moveText.ts'
import { START_ID, type MoveTree } from '../chess/moveTree.ts'
import { isKeyGrade, type Grade } from '../review/grades.ts'
import { GradeIcon } from './GradeIcon.tsx'
import { Icon } from './Icon.tsx'
import './MoveList.css'

type MovePart = Extract<MoveTextPart, { type: 'move' }>

// The main line is a table with White on the left and Black on the right. The
// side variations go on their own rows in between.
type MoveRow =
  | { type: 'moves'; numberText: string; white?: MovePart; black?: MovePart }
  | { type: 'variations'; parts: MoveTextPart[] }

type MoveListProps = {
  tree: MoveTree
  // The move that's on the board right now.
  currentId: number
  isInSideVariation: boolean
  // The grades from the review, by node id.
  grades: Map<number, Grade>
  onSelect: (nodeId: number) => void
  onPromote: () => void
  onDelete: () => void
}

export function MoveList({
  tree,
  currentId,
  isInSideVariation,
  grades,
  onSelect,
  onPromote,
  onDelete,
}: MoveListProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const rows = getMoveRows(getMoveTextParts(tree), tree)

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

  function renderMove(part: MovePart) {
    const grade = grades.get(part.nodeId)
    return (
      <button
        type="button"
        aria-current={part.nodeId === currentId ? 'step' : undefined}
        onClick={() => onSelect(part.nodeId)}
      >
        {part.san}
        {/* Icons on every move would be too much. */}
        {grade && isKeyGrade(grade) && <GradeIcon grade={grade} />}
      </button>
    )
  }

  function renderVariationPart(part: MoveTextPart) {
    if (part.type === 'open') return '('
    if (part.type === 'close') return ') '
    return (
      <>
        {part.numberText && `${part.numberText} `}
        {renderMove(part)}{' '}
      </>
    )
  }

  return (
    <div className="move-panel">
      <div ref={listRef} className="move-list" aria-label="Moves" role="group">
        {rows.length === 0 && (
          <p>Play a move on the board, or load a game. The moves show up here.</p>
        )}
        {rows.map((row, index) =>
          row.type === 'moves' ? (
            <div key={index} className="move-row">
              <span>{row.numberText}</span>
              <span>{row.white && renderMove(row.white)}</span>
              <span>{row.black && renderMove(row.black)}</span>
            </div>
          ) : (
            <div key={index} className="variation-row">
              {row.parts.map((part, partIndex) => (
                <span key={partIndex}>{renderVariationPart(part)}</span>
              ))}
            </div>
          ),
        )}
      </div>

      {/* They only show up when there's something to use them on. */}
      {currentId !== START_ID && (
        <div className="move-actions">
          {isInSideVariation && (
            <button type="button" className="quiet-button" onClick={onPromote}>
              <Icon name="promote" size={16} />
              Make main line
            </button>
          )}
          <button type="button" className="quiet-button" onClick={onDelete}>
            <Icon name="delete" size={16} />
            Delete from here
          </button>
        </div>
      )}
    </div>
  )
}

function getMoveRows(parts: MoveTextPart[], tree: MoveTree): MoveRow[] {
  const rows: MoveRow[] = []

  for (const part of parts) {
    const lastRow = rows.at(-1)

    if (part.type !== 'move' || part.depth > 0) {
      if (lastRow?.type === 'variations') lastRow.parts.push(part)
      else rows.push({ type: 'variations', parts: [part] })
      continue
    }

    const isWhiteMove = tree.nodes[part.nodeId].move!.color === 'w'
    if (isWhiteMove) {
      rows.push({ type: 'moves', numberText: part.numberText, white: part })
    } else if (lastRow?.type === 'moves') {
      lastRow.black = part
    } else {
      // After a variation, or when the game starts with Black to move.
      rows.push({ type: 'moves', numberText: part.numberText, black: part })
    }
  }
  return rows
}
