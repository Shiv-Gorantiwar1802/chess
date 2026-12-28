import type { PieceSymbol } from 'chess.js'
import type { PieceColor, PieceType } from '../chess/position.ts'
import { PieceIcon } from './PieceIcon.tsx'
import './PromotionPicker.css'

const PROMOTION_CHOICES: { symbol: PieceSymbol; type: PieceType }[] = [
  { symbol: 'q', type: 'queen' },
  { symbol: 'n', type: 'knight' },
  { symbol: 'r', type: 'rook' },
  { symbol: 'b', type: 'bishop' },
]

type PromotionPickerProps = {
  color: PieceColor
  columnIndex: number
  // Black promotes at the bottom, unless the board is flipped.
  isAtTop: boolean
  onPick: (symbol: PieceSymbol) => void
  onCancel: () => void
}

// Covers the board while a pawn is waiting to promote. Clicking anywhere
// outside the four pieces takes the move back.
export function PromotionPicker({
  color,
  columnIndex,
  isAtTop,
  onPick,
  onCancel,
}: PromotionPickerProps) {
  return (
    <div
      className="promotion-overlay"
      onClick={onCancel}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <div
        className={`promotion-choices ${isAtTop ? 'at-top' : 'at-bottom'}`}
        style={{ left: `${columnIndex * 12.5}%` }}
        role="dialog"
        aria-label="Promote pawn to"
      >
        {PROMOTION_CHOICES.map(({ symbol, type }) => (
          <button
            key={symbol}
            type="button"
            aria-label={type}
            autoFocus={type === 'queen'}
            onClick={(event) => {
              // Otherwise the click also reaches the overlay and cancels.
              event.stopPropagation()
              onPick(symbol)
            }}
          >
            <PieceIcon piece={{ color, type }} />
          </button>
        ))}
      </div>
    </div>
  )
}
