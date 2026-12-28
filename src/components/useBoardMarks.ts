import { useState, type PointerEvent } from 'react'
import type { Square } from 'chess.js'

export type MarkColor = 'default' | 'green' | 'blue'

// An arrow, or a highlighted square if it starts and ends on the same one.
export type BoardMark = {
  from: Square
  to: Square
  color: MarkColor
}

// Keeps track of what gets drawn on the board with the right mouse button.
export function useBoardMarks(getSquareAt: (event: PointerEvent) => Square | null) {
  const [marks, setMarks] = useState<BoardMark[]>([])
  // The one being drawn right now, while the button is still down.
  const [draftMark, setDraftMark] = useState<BoardMark | null>(null)

  const otherMarks = marks.filter((mark) => !draftMark || !isSamePlace(mark, draftMark))

  function startMark(event: PointerEvent) {
    const square = getSquareAt(event)
    if (!square) return
    // Keeps the events coming even if the pointer leaves the board.
    event.currentTarget.setPointerCapture(event.pointerId)
    setDraftMark({ from: square, to: square, color: getMarkColor(event) })
  }

  function moveMark(event: PointerEvent) {
    const square = getSquareAt(event)
    if (draftMark && square && square !== draftMark.to) {
      setDraftMark({ ...draftMark, to: square })
    }
  }

  function finishMark(event: PointerEvent) {
    if (!draftMark) return
    setDraftMark(null)
    // Letting go outside the board cancels it.
    if (!getSquareAt(event)) return

    // Drawing the same thing twice removes it, and another color replaces it.
    const existingMark = marks.find((mark) => isSamePlace(mark, draftMark))
    const isRemoving = existingMark?.color === draftMark.color
    setMarks(isRemoving ? otherMarks : [...otherMarks, draftMark])
  }

  return {
    visibleMarks: draftMark ? [...otherMarks, draftMark] : marks,
    startMark,
    moveMark,
    finishMark,
    cancelMark: () => setDraftMark(null),
    clearMarks: () => setMarks([]),
  }
}

function isSamePlace(first: BoardMark, second: BoardMark): boolean {
  return first.from === second.from && first.to === second.to
}

function getMarkColor(event: PointerEvent): MarkColor {
  if (event.shiftKey) return 'green'
  if (event.altKey) return 'blue'
  return 'default'
}
